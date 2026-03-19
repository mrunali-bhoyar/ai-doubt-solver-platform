import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

/**
 * Global Genkit instance configured with the Google AI plugin.
 * Switched to 'gemini-1.5-flash' for maximum reliability with structured output (Quizzes, Planners, JSON).
 */
export const ai = genkit({
  plugins: [googleAI({ apiVersion: 'v1beta' })],
  model: 'googleai/gemini-1.5-flash',
});

/**
 * Shared utility for AI API calls with robust failsafe logic.
 * Implements max 2 retries and a rule-based fallback system to ensure
 * the user ALWAYS receives a meaningful answer.
 */
export async function withAIRetry(aiFunction: any, fallbackSource: string = "") {
  const maxRetries = 2;
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await aiFunction();

      // If API succeeds and returns a valid result, return it.
      if (result) return result;

    } catch (error) {
      lastError = error;
      console.error(`AI Attempt ${attempt + 1} failed:`, error);

      // Wait before retry (2 seconds)
      await new Promise(res => setTimeout(res, 2000));
    }
  }

  // --- FALLBACK SYSTEM ---
  // If all retries fail, return a default answer based on the question keywords
  console.warn("AI failed after retries, applying rule-based fallback:", lastError);
  
  const q = (fallbackSource || "").toLowerCase();

  if (q.includes("graphics")) {
    return "Graphics are visual images or designs used in computers to represent information.";
  }

  if (q.includes("tree")) {
    return "A tree is a hierarchical data structure consisting of nodes connected by edges.";
  }

  if (q.includes("database")) {
    return "A database is an organized collection of data that can be accessed and managed.";
  }

  // Catch-all fallback ensures we NEVER return undefined or empty string
  return "This topic refers to a concept in your subject. Please try again for a detailed explanation.";
}
