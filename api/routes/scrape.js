import express from "express";
import axios from "axios";
import * as cheerio from "cheerio";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "URL is required" });

    const response = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
      }
    });

    const $ = cheerio.load(response.data);
    
    // Remove scripts, styles, etc.
    $("script, style, noscript, nav, header, footer, aside, iframe").remove();
    
    const title = $("title").text().trim();
    const bodyText = $("body").text().replace(/\s+/g, ' ').trim();
    
    res.json({ title, content: bodyText });
  } catch (error) {
    console.error("Scraping error:", error);
    res.status(500).json({ error: "Failed to scrape URL", details: error.message });
  }
});

export default router;
