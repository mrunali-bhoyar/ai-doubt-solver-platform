import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

/**
 * Global Genkit instance configured with the Google AI plugin.
 * We use 'v1beta' to ensure full support for the stable Gemini Pro model.
 */
export const ai = genkit({
  plugins: [googleAI({ apiVersion: 'v1beta' })],
  model: 'googleai/gemini-pro',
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

      // Identify 429 Too Many Requests or transient server errors
      const isRetryable = status === 429 || 
                          status === 500 || 
                          errorMessage.includes('429') || 
                          errorMessage.toLowerCase().includes('too many requests');

      if (isRetryable && attempt < maxRetries) {
        // Wait for the specified delay before retrying
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      
      // If not retryable or max retries reached, exit loop
      break;
    }
  }
  
  // Log the actual error for server logs
  console.error("Gemini API persistent failure:", lastError);

  // Return the user-friendly message requested
  throw new Error("AI is currently unavailable, please try again later");
}
