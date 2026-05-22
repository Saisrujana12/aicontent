// backend/server.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import summarizeRouter from "./routes/summarize.js";
import authRouter from "./routes/auth.js";
import scrapeRouter from "./routes/scrape.js";
import analyzeRouter from "./routes/analyze.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.use("/api", summarizeRouter);
app.use("/api/auth", authRouter);
app.use("/api/scrape", scrapeRouter); // not inside /api namespace again
app.use("/api/analyze", analyzeRouter);

const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}

export default app;
