import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

/**
 * Global Genkit instance configured with the Google AI plugin.
 * We use 'v1' apiVersion for maximum stability across regions.
 */
export const ai = genkit({
  plugins: [googleAI({ apiVersion: 'v1' })],
  model: 'googleai/gemini-1.5-flash',
});

/**
 * Shared utility for AI API calls with retry logic for 429 and common transient errors.
 * Implements: Max 2 retries, 2 second delay between attempts.
 */
export async function withAIRetry<T>(fn: () => Promise<T>, maxRetries = 2, delay = 2000): Promise<T> {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      // Log the error for debugging
      console.error(`AI API call failed on attempt ${attempt + 1}:`, error.message);

      // Identify 429 Too Many Requests (Rate Limit)
      const isRateLimit = error?.status === 429 || 
                          error?.message?.includes('429') || 
                          error?.message?.toLowerCase().includes('too many requests');

      // Identify common transient errors that might benefit from a retry (500, 503, 504)
      const isTransient = error?.status === 500 || error?.status === 503 || error?.status === 504;

      if ((isRateLimit || isTransient) && attempt < maxRetries) {
        const waitTime = delay * (attempt + 1); // Simple backoff
        console.warn(`Transient error detected (${error?.status || 'unknown'}). Retrying in ${waitTime}ms... (Attempt ${attempt + 1}/${maxRetries})`);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
        continue;
      }
      
      // If it's a 404 (Model not found) or other non-retriable error, break immediately
      break;
    }
  }
  
  // Normalize the error message for the UI
  let errorMessage = lastError?.message || "The AI service is currently busy. Please try again in a few moments.";
  
  // Specific guidance for 404 errors
  if (errorMessage.includes('404') || errorMessage.toLowerCase().includes('not found')) {
    errorMessage = `AI Configuration Error: The Gemini model was not found at the API endpoint. Please ensure your API key has access to 'gemini-1.5-flash' in your region.`;
  } else if (errorMessage.toLowerCase().includes('safety')) {
    errorMessage = `The AI could not generate a response because the content was flagged by safety filters. Please rephrase your question.`;
  }

  throw new Error(errorMessage);
}
