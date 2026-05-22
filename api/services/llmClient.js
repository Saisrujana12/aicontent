import dotenv from "dotenv";
import { ChatGroq } from "@langchain/groq";

dotenv.config();

process.env.LANGCHAIN_TRACING_V2 = process.env.LANGSMITH_TRACING || "false";
process.env.LANGCHAIN_ENDPOINT = process.env.LANGSMITH_ENDPOINT || "https://api.smith.langchain.com";
process.env.LANGCHAIN_API_KEY = process.env.LANGSMITH_API_KEY;
process.env.LANGCHAIN_PROJECT = process.env.LANGSMITH_PROJECT || "aiii";

export async function getEmbedding(text) {
  const dims = 384;
  const vec = new Array(dims).fill(0);
  for (let i = 0; i < text.length; i += 1) {
    const idx = i % dims;
    vec[idx] += text.charCodeAt(i) / 1000;
  }
  const mag = Math.sqrt(vec.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vec.map((value) => value / mag);
}

const STOP_WORDS = new Set([
  "a", "about", "after", "all", "also", "an", "and", "any", "are", "as", "at",
  "be", "but", "by", "can", "for", "from", "has", "have", "how", "in", "into",
  "is", "it", "its", "just", "more", "not", "of", "on", "or", "our", "out",
  "over", "should", "than", "that", "the", "their", "them", "there", "they",
  "this", "those", "through", "to", "under", "very", "was", "were", "what",
  "when", "where", "who", "why", "will", "with", "would", "you", "your",
]);

const getModeInstructions = (mode) => {
  switch (mode) {
    case "detailed":
      return "Produce a comprehensive, detailed paragraph summary that includes all key points and supporting details.";
    case "bullets":
      return "Produce a summary as a list of bullet points capturing the main ideas.";
    case "takeaways":
      return "Produce a summary structured as numbered key takeaways with actionable insights.";
    case "tweet":
      return "Produce a concise summary that fits within a 280-character tweet, including relevant hashtags.";
    case "brief":
    default:
      return "Produce a short, 2-3 sentence summary.";
  }
};

function normalizeTags(tags) {
  if (Array.isArray(tags)) {
    return tags.map((tag) => String(tag).trim()).filter(Boolean).slice(0, 5);
  }

  if (typeof tags === "string") {
    return tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 5);
  }

  return [];
}

function getResponseText(content) {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item?.text) {
          return item.text;
        }

        return "";
      })
      .join("\n");
  }

  return String(content ?? "");
}

function extractJsonPayload(rawText) {
  const cleaned = rawText.replace(/```json\s*/gi, "").replace(/```/g, "").trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) {
      return null;
    }

    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

function getTopTerms(content, limit = 5) {
  const frequencies = new Map();
  const words = content.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || [];

  for (const word of words) {
    if (STOP_WORDS.has(word)) {
      continue;
    }
    frequencies.set(word, (frequencies.get(word) || 0) + 1);
  }

  return [...frequencies.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

function splitIntoSentences(content) {
  const normalized = content.replace(/\s+/g, " ").trim();
  const parts = normalized.split(/(?<=[.!?])\s+/).filter(Boolean);

  if (parts.length > 1) {
    return parts;
  }

  const words = normalized.split(/\s+/).filter(Boolean);
  const chunks = [];
  for (let index = 0; index < words.length; index += 28) {
    chunks.push(`${words.slice(index, index + 28).join(" ")}.`);
  }
  return chunks;
}

function buildFallbackSummary(content, mode = "brief") {
  const sentences = splitIntoSentences(content);
  const topTerms = getTopTerms(content, 12);
  const termSet = new Set(topTerms);

  const scored = sentences.map((sentence, index) => {
    const words = sentence.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || [];
    const score = words.reduce((total, word) => total + (termSet.has(word) ? 2 : 0), 0) + Math.max(0, 4 - index);
    return { sentence: sentence.trim(), index, score };
  });

  const sentenceCountByMode = {
    brief: 2,
    detailed: 6,
    bullets: 5,
    takeaways: 5,
    tweet: 1,
  };

  const selectedCount = sentenceCountByMode[mode] || 3;
  const selected = scored
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, Math.min(selectedCount, sentences.length))
    .sort((a, b) => a.index - b.index)
    .map((item) => item.sentence);

  let summary = selected.join(" ");

  if (mode === "bullets") {
    summary = selected.map((sentence) => `- ${sentence}`).join("\n");
  } else if (mode === "takeaways") {
    summary = selected.map((sentence, index) => `${index + 1}. ${sentence}`).join("\n");
  } else if (mode === "tweet") {
    const compact = summary.replace(/\s+/g, " ").trim();
    summary = compact.length > 260 ? `${compact.slice(0, 257).trim()}...` : compact;
  }

  if (!summary) {
    summary = content.split(/\s+/).slice(0, 80).join(" ");
  }

  return {
    summary,
    tags: getTopTerms(content, 5),
    provider: "local-fallback",
    fallbackUsed: true,
    warning: "AI service unavailable, so a local summary was generated instead.",
  };
}

function createChatClient(temperature) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  return new ChatGroq({
    apiKey,
    modelName: "llama-3.3-70b-versatile",
    temperature,
  });
}

export async function generateSummary(content, mode = "brief", targetLanguage = "English", tone = "professional") {
  const chat = createChatClient(0.3);

  if (!chat) {
    return buildFallbackSummary(content, mode);
  }

  const modeInstruction = getModeInstructions(mode);
  const prompt = `You are an expert content summarizer.
Instruction: ${modeInstruction}
Tone: Adopt a ${tone} tone in the summary.
Important: Translate the summary into ${targetLanguage}.
Provide up to 5 relevant tags (comma-separated) in ${targetLanguage} that capture the main topics.
Output ONLY valid JSON with keys "summary" (string) and "tags" (array of strings). No markdown, no explanation.

Text:
${content}`;

  try {
    const response = await chat.invoke(prompt);
    const raw = getResponseText(response.content).trim();
    const parsed = extractJsonPayload(raw);

    if (!parsed || typeof parsed.summary !== "string" || !parsed.summary.trim()) {
      return buildFallbackSummary(content, mode);
    }

    return {
      summary: parsed.summary.trim(),
      tags: normalizeTags(parsed.tags),
      provider: "groq",
      fallbackUsed: false,
      warning: null,
    };
  } catch (error) {
    console.error("LLM Error:", error?.message || error);
    return buildFallbackSummary(content, mode);
  }
}

export async function analyzeSentiment(content) {
  const chat = createChatClient(0.1);
  if (!chat) {
    throw new Error("Missing GROQ API key");
  }

  const prompt = `Analyze the following text and return ONLY valid JSON with these keys:
- "sentiment": object with "label" (positive, negative, neutral, or mixed), "score" (number between -1 and 1), and "emoji" (a relevant single emoji).
- "readability": object with "level" (Easy, Medium, Hard) and "gradeLevel" (number).
- "topics": array of up to 5 main topic strings.
- "keyPhrases": array of up to 5 key phrases.

Text:
${content}`;

  try {
    const response = await chat.invoke(prompt);
    const raw = getResponseText(response.content).trim();
    const parsed = extractJsonPayload(raw);

    if (!parsed) {
      throw new Error("Invalid analysis payload");
    }

    return parsed;
  } catch {
    return {
      sentiment: { label: "neutral", score: 0, emoji: ":|" },
      readability: { level: "Medium", gradeLevel: 8 },
      topics: [],
      keyPhrases: [],
    };
  }
}

export default { getEmbedding, generateSummary, analyzeSentiment };
