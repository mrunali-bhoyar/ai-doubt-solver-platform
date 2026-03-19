import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

/**
 * Global Genkit instance configured with the Google AI plugin.
 * We use 'gemini-1.5-flash' as it is the most stable and feature-rich model for this app.
 * 'v1beta' version is explicitly set to support advanced system instructions.
 */
export const ai = genkit({
  plugins: [googleAI({ apiVersion: 'v1beta' })],
  model: 'googleai/gemini-1.5-flash',
});

/**
 * Shared utility for AI API calls with advanced retry logic.
 * Implements: Max 3 retries, exponential backoff, and detection of transient fetch errors.
 */
export async function withAIRetry<T>(fn: () => Promise<T>, maxRetries = 3, delay = 2000): Promise<T> {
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
      // 5xx: Transient server errors
      // UNKNOWN/fetch: Connectivity issues in cloud environments
      const isRetryable = status === 429 || 
                          (status >= 500 && status <= 504) ||
                          errorMessage.includes('429') || 
                          errorMessage.toLowerCase().includes('too many requests') ||
                          errorMessage.toLowerCase().includes('fetch') ||
                          errorMessage.toLowerCase().includes('transient') ||
                          errorMessage.includes('UNKNOWN');

      if (isRetryable && attempt < maxRetries) {
        // Wait with exponential backoff (2s, 4s, 6s)
        const waitTime = delay * (attempt + 1);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
        continue;
      }
      
      // If not retryable or max retries reached, exit loop
      break;
    }
  }
  
  // Log the actual error for server logs to help debugging
  console.error("Gemini API Persistent Failure:", lastError);

  // Return a user-friendly error message with a diagnostic hint
  const technicalHint = lastError?.message ? ` (${lastError.message.slice(0, 100)}...)` : "";
  throw new Error(`AI is currently unavailable. We've tried to reconnect but the service is still busy. Please try again in a moment.${technicalHint}`);
}
