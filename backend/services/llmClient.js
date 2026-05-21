// backend/services/llmClient.js
import dotenv from "dotenv";
import { ChatGroq } from "@langchain/groq";

dotenv.config();

// Ensure both LangChain and LangSmith variables are recognized
process.env.LANGCHAIN_TRACING_V2 = process.env.LANGSMITH_TRACING || "true";
process.env.LANGCHAIN_ENDPOINT = process.env.LANGSMITH_ENDPOINT || "https://api.smith.langchain.com";
process.env.LANGCHAIN_API_KEY = process.env.LANGSMITH_API_KEY;
process.env.LANGCHAIN_PROJECT = process.env.LANGSMITH_PROJECT || "aiii";

export async function getEmbedding(text) {
  const dims = 384;
  const vec = new Array(dims).fill(0);
  for (let i = 0; i < text.length; i++) {
    const idx = i % dims;
    vec[idx] += text.charCodeAt(i) / 1000;
  }
  const mag = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => v / mag);
}

const getModeInstructions = (mode) => {
  switch (mode) {
    case 'detailed': return "Produce a comprehensive, detailed paragraph summary that includes all key points and supporting details.";
    case 'bullets': return "Produce a summary as a list of bullet points capturing the main ideas.";
    case 'takeaways': return "Produce a summary structured as numbered key takeaways with actionable insights.";
    case 'tweet': return "Produce a concise summary that fits within a 280-character tweet, including relevant hashtags.";
    case 'brief':
    default: return "Produce a short, 2-3 sentence summary.";
  }
};

export async function generateSummary(content, mode = 'brief', targetLanguage = 'English') {
  const modeInstruction = getModeInstructions(mode);
  const prompt = `You are an expert content summarizer. 
Instruction: ${modeInstruction}
Important: Translate the summary into ${targetLanguage}.
Provide up to 5 relevant tags (comma-separated) in ${targetLanguage} that capture the main topics. 
Output ONLY valid JSON with keys "summary" (string) and "tags" (array of strings). No markdown, no explanation.

Text:
${content}`;

  const chat = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    modelName: "llama-3.3-70b-versatile",
    temperature: 0.3,
  });

  try {
    const response = await chat.invoke(prompt);
    const raw = response.content.trim();
    const jsonStr = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(jsonStr);
    return { summary: parsed.summary || raw, tags: Array.isArray(parsed.tags) ? parsed.tags : [] };
  } catch (e) {
    console.error("LLM Error:", e);
    return { summary: "Failed to generate summary.", tags: [] };
  }
}

export async function analyzeSentiment(content) {
  const prompt = `Analyze the following text and return ONLY valid JSON with these keys:
- "sentiment": object with "label" (positive, negative, neutral, or mixed), "score" (number between -1 and 1), and "emoji" (a relevant single emoji).
- "readability": object with "level" (Easy, Medium, Hard) and "gradeLevel" (number).
- "topics": array of up to 5 main topic strings.
- "keyPhrases": array of up to 5 key phrases.

Text:
${content}`;

  const chat = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    modelName: "llama-3.3-70b-versatile",
    temperature: 0.1,
  });

  try {
    const response = await chat.invoke(prompt);
    const raw = response.content.trim();
    const jsonStr = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(jsonStr);
  } catch (e) {
    return {
      sentiment: { label: "neutral", score: 0, emoji: "😐" },
      readability: { level: "Medium", gradeLevel: 8 },
      topics: [],
      keyPhrases: []
    };
  }
}

export default { getEmbedding, generateSummary, analyzeSentiment };
