// backend/routes/summarize.js
import express from "express";
import { upsertDocument } from "../services/chromaClient.js";
import { generateSummary, getEmbedding } from "../services/llmClient.js";
import crypto from "crypto";

const router = express.Router();

router.post("/summarize", async (req, res) => {
  try {
    const { content, mode = "brief", targetLanguage = "English" } = req.body;
    if (!content) {
      return res.status(400).json({ error: "Content is required" });
    }

    const { summary, tags } = await generateSummary(content, mode, targetLanguage);

    let sourceId = crypto.randomUUID();
    try {
      const embedding = await getEmbedding(content);
      sourceId = await upsertDocument(content, embedding);
    } catch (chromaErr) {
      console.warn("ChromaDB storage skipped:", chromaErr.message);
    }

    const wordCount = {
      original: content.split(/\s+/).filter(Boolean).length,
      summary: summary.split(/\s+/).filter(Boolean).length
    };
    
    const readingTime = {
      original: Math.max(1, Math.ceil(wordCount.original / 200)), // avg 200 wpm
      summary: Math.max(1, Math.ceil(wordCount.summary / 200))
    };

    res.json({ summary, tags, sourceId, mode, wordCount, readingTime });
  } catch (err) {
    console.error("Summarize error:", err?.response?.data || err.message);
    res.status(500).json({ error: err?.response?.data?.error?.message || "Internal server error" });
  }
});

export default router;
