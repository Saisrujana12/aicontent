// backend/routes/summarize.js
import express from "express";
import { upsertDocument } from "../services/chromaClient.js";
import { generateSummary, getEmbedding } from "../services/llmClient.js";
import { MAX_CONTENT_WORDS, prepareContent } from "../services/textUtils.js";
import crypto from "crypto";

const router = express.Router();

router.post("/summarize", async (req, res) => {
  try {
    const { content, mode = "brief", tone = "professional", targetLanguage = "English" } = req.body;
    if (!content) {
      return res.status(400).json({ error: "Content is required" });
    }

    const preparedContent = prepareContent(content, MAX_CONTENT_WORDS);
    if (!preparedContent.text) {
      return res.status(400).json({ error: "No usable text found after cleaning the input" });
    }

    const { summary, tags, provider, fallbackUsed, warning } = await generateSummary(
      preparedContent.text,
      mode,
      targetLanguage,
      tone
    );

    let sourceId = crypto.randomUUID();
    try {
      const embedding = await getEmbedding(preparedContent.text);
      sourceId = await upsertDocument(preparedContent.text, embedding);
    } catch (chromaErr) {
      console.warn("ChromaDB storage skipped:", chromaErr.message);
    }

    const wordCount = {
      original: preparedContent.originalWords,
      processed: preparedContent.processedWords,
      summary: summary.split(/\s+/).filter(Boolean).length
    };
    
    const readingTime = {
      original: Math.max(1, Math.ceil(wordCount.original / 200)), // avg 200 wpm
      summary: Math.max(1, Math.ceil(wordCount.summary / 200))
    };

    res.json({
      summary,
      tags,
      sourceId,
      mode,
      wordCount,
      readingTime,
      processing: {
        maxWords: preparedContent.maxWords,
        wasTrimmed: preparedContent.wasTrimmed,
        wasCleaned: preparedContent.wasCleaned,
        provider,
        fallbackUsed,
        warning,
      }
    });
  } catch (err) {
    console.error("Summarize error:", err);
    const message = err?.response?.data?.error?.message || err?.message || "Unable to summarize right now. Please try again.";
    res.status(500).json({ error: message });
  }
});

export default router;
