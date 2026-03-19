import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

/**
 * Global Genkit instance configured with the Google AI plugin.
 * Switched to 'gemini-pro' for maximum reliability as requested.
 */
export const ai = genkit({
  plugins: [googleAI({ apiVersion: 'v1beta' })],
  model: 'googleai/gemini-pro',
});

/**
 * Shared utility for AI API calls with requested failsafe logic.
 * Implements max 2 retries, 2s delay, and returns a graceful fallback message
 * instead of throwing an error, preventing UI crashes.
 */
export async function withAIRetry(aiFunction: any) {
  const maxRetries = 2;
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await aiFunction();

      if (result) return result;

    } catch (error) {
      lastError = error;
      console.error(`AI Attempt ${attempt + 1} failed:`, error);

      // wait before retry (2 seconds)
      await new Promise(res => setTimeout(res, 2000));
    }
  }

  // ✅ NEVER THROW ERROR
  console.warn("AI failed after retries:", lastError);

  return "⚠️ AI is busy right now. Please try again in a moment.";
}
