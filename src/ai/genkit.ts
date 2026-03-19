import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

/**
 * Global Genkit instance configured with the Google AI plugin.
 * We use 'gemini-1.5-flash' as it is the most stable, fastest, and has the highest rate limits
 * for most API key tiers. 'v1beta' is used to ensure full support for system instructions.
 */
export const ai = genkit({
  plugins: [googleAI({ apiVersion: 'v1beta' })],
  model: 'googleai/gemini-1.5-flash',
});

/**
 * Shared utility for AI API calls with retry logic.
 * Implements: Max 2 retries, 2 second delay between attempts.
 * Returns user-friendly messages on persistent failure.
 */
export async function withAIRetry<T>(fn: () => Promise<T>, maxRetries = 2, delay = 2000): Promise<T> {
  let lastError: any;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Execute the AI call
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      const errorMessage = error?.message || "";
      const status = error?.status;

      // Identify retryable errors:
      // 429: Too Many Requests
      // 500, 503, 504: Transient server errors
      const isRetryable = status === 429 || 
                          status === 500 || 
                          status === 503 ||
                          status === 504 ||
                          errorMessage.includes('429') || 
                          errorMessage.toLowerCase().includes('too many requests') ||
                          errorMessage.toLowerCase().includes('transient');

      if (isRetryable && attempt < maxRetries) {
        // Wait for the specified delay before retrying
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      
      // If not retryable or max retries reached, exit loop
      break;
    }
  }
  
  // Log the actual error for server logs to help debugging
  console.error("Gemini API persistent failure:", lastError);

  // Return a user-friendly error message that includes a hint of the real problem
  const technicalHint = lastError?.message ? ` (${lastError.message.slice(0, 60)}...)` : "";
  throw new Error(`AI is currently unavailable, please try again later.${technicalHint}`);
}
