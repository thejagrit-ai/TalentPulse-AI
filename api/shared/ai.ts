import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load .env.local first (highest priority), then .env
dotenv.config({ path: ".env.local" });
dotenv.config();

let aiInstance: GoogleGenAI | null = null;

function getAi(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY environment variable is required.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "vercel-runtime",
        },
      },
    });
  }
  return aiInstance;
}

export const ai = {
  get models() {
    return getAi().models;
  },
};

export { Type };
