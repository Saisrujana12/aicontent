// backend/services/chromaClient.js
import axios from "axios";
import dotenv from "dotenv";
import { getEmbedding } from "./llmClient.js";

dotenv.config();

const CHROMA_HOST = process.env.CHROMA_HOST; // e.g., https://api.trychroma.com
const API_KEY = process.env.CHROMA_API_KEY;
const TENANT = process.env.CHROMA_TENANT;
const DATABASE = process.env.CHROMA_DATABASE;

const instance = axios.create({
  baseURL: `${CHROMA_HOST}/api/v1`,
  headers: {
    "Authorization": `Bearer ${API_KEY}`,
    "Content-Type": "application/json",
  },
});

/**
 * Upsert a document (content) with its embedding into the "default" collection.
 * Returns the document ID (UUID).
 */
export async function upsertDocument(content, embedding, existingId = null) {
  const id = existingId || crypto.randomUUID();

  const payload = {
    ids: [id],
    documents: [content],
    embeddings: [embedding],
  };

  await instance.post(
    `/tenants/${TENANT}/databases/${DATABASE}/collections/default/upsert`,
    payload
  );

  return id;
}

/**
 * Generate an embedding for a piece of text.
 * Delegates to OpenAI via llmClient.
 */
export { getEmbedding };

/**
 * Query similar documents by embedding vector.
 * Not used currently but kept for future features.
 */
export async function querySimilar(embedding, topK = 5) {
  const payload = {
    query_embeddings: [embedding],
    n_results: topK,
  };

  const resp = await instance.post(
    `/tenants/${TENANT}/databases/${DATABASE}/collections/default/query`,
    payload
  );

  return resp.data;
}

export default { upsertDocument, getEmbedding, querySimilar };
