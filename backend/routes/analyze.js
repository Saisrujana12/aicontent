import express from "express";
import { analyzeSentiment } from "../services/llmClient.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: "Missing content" });

    // Count word frequency
    const words = content.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 3);
    const counts = {};
    for (const w of words) {
      counts[w] = (counts[w] || 0) + 1;
    }
    const wordFrequency = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .reduce((obj, [k, v]) => ({ ...obj, [k]: v }), {});

    const analysis = await analyzeSentiment(content);
    
    res.json({ ...analysis, wordFrequency });
  } catch (error) {
    console.error("Analyze Error:", error);
    res.status(500).json({ error: "Failed to analyze content" });
  }
});

export default router;
