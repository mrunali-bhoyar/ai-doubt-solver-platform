import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

/**
 * Global Genkit instance configured with the Google AI plugin.
 * We use 'v1beta' to ensure full support for system instructions, 
 * multimodal features, and structured output.
 */
export const ai = genkit({
  plugins: [googleAI({ apiVersion: 'v1beta' })],
  model: 'googleai/gemini-1.5-flash',
});

/**
 * Shared utility for AI API calls with retry logic for 429 and common transient errors.
 * Implements: Max 2 retries, 2 second delay between attempts with backoff.
 */
export async function withAIRetry<T>(fn: () => Promise<T>, maxRetries = 2, delay = 2000): Promise<T> {
  let lastError: any;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      const errorMessage = error?.message || "";
      const status = error?.status;

      // Log the error for debugging
      console.error(`AI API call failed on attempt ${attempt + 1}:`, errorMessage);

      // Identify 429 Too Many Requests (Rate Limit)
      const isRateLimit = status === 429 || 
                          errorMessage.includes('429') || 
                          errorMessage.toLowerCase().includes('too many requests');

      // Identify common transient errors (500, 503, 504)
      const isTransient = status === 500 || status === 503 || status === 504;

      if ((isRateLimit || isTransient) && attempt < maxRetries) {
        const waitTime = delay * (attempt + 1);
        console.warn(`Transient error detected. Retrying in ${waitTime}ms... (Attempt ${attempt + 1}/${maxRetries})`);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
        continue;
      }
      
      // If it's a 404 (Model not found), 400 (Bad request), or we've exhausted retries, break immediately
      break;
    }
  }
  
  // Normalize the error message for the UI
  let finalMessage = "The AI service is currently busy. Please try again in a few moments.";
  const rawError = lastError?.message || "";

  if (rawError.includes('404') || rawError.toLowerCase().includes('not found')) {
    finalMessage = `AI Configuration Error: The Gemini model was not found. Please ensure your API key has access to 'gemini-1.5-flash' and that the region is supported.`;
  } else if (rawError.toLowerCase().includes('systeminstruction') || rawError.includes('400')) {
    finalMessage = `AI Protocol Error: The API request was rejected. This usually indicates a temporary service mismatch. Retrying the action usually helps.`;
  } else if (rawError.toLowerCase().includes('safety')) {
    finalMessage = `The AI could not generate a response because the content was flagged by safety filters. Please rephrase your question.`;
  } else if (rawError.toLowerCase().includes('rate limit') || rawError.includes('429')) {
    finalMessage = `Rate limit exceeded. Please wait a few seconds before trying again.`;
  }

  throw new Error(finalMessage);
}
