import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-1.5-flash',
});

/**
 * Shared utility for AI API calls with retry logic for 429 errors.
 * Implements: Max 2 retries, 2 second delay between attempts.
 */
export async function withAIRetry<T>(fn: () => Promise<T>, maxRetries = 2, delay = 2000): Promise<T> {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      // Identify 429 Too Many Requests (Rate Limit)
      const isRateLimit = error?.status === 429 || 
                          error?.message?.includes('429') || 
                          error?.message?.toLowerCase().includes('too many requests');

      if (isRateLimit && attempt < maxRetries) {
        console.warn(`Gemini API 429 (Rate Limit) detected. Retrying in ${delay}ms... (Attempt ${attempt + 1}/${maxRetries})`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      
      // If not a rate limit error or last attempt, log and break
      console.error(`AI API call failed on attempt ${attempt + 1}:`, error);
      break;
    }
  }
  
  // Throw a user-friendly error message
  const finalError = lastError?.message || "The AI service is currently busy. Please try again in a few moments.";
  throw new Error(finalError);
}
