'use server';
/**
 * @fileOverview A Genkit flow for moderating academic content.
 *
 * - moderateContent - A function that evaluates text for spam, abuse, or irrelevance.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const ModerationInputSchema = z.object({
  text: z.string().describe('The content to be moderated (question or answer).'),
  contentType: z.enum(['question', 'answer']).describe('The type of content being posted.'),
});

const ModerationOutputSchema = z.object({
  isSafe: z.boolean().describe('Whether the content is acceptable for the platform.'),
  category: z.enum(['safe', 'spam', 'abuse', 'irrelevant']).describe('The moderation category.'),
  reason: z.string().optional().describe('The reason for rejection, if not safe.'),
});

export async function moderateContent(input: {text: string, contentType: 'question' | 'answer'}) {
  const result = await withAIRetry(() => moderateContentFlow(input));
  // If the result is a string (fallback from withAIRetry), default to safe to avoid blocking valid user input
  if (typeof result === 'string') {
    return { isSafe: true, category: 'safe' as const };
  }
  return result as z.infer<typeof ModerationOutputSchema>;
}

const moderationPrompt = ai.definePrompt({
  name: 'moderationPrompt',
  input: {schema: ModerationInputSchema},
  output: {schema: ModerationOutputSchema},
  prompt: `You are an AI content moderator for "SmartDoubt AI", a professional academic doubt-solving platform.

Your task is to analyze the following {{{contentType}}} and determine if it follows community guidelines.

CONTENT TO ANALYZE:
"""
{{{text}}}
"""

REJECTION CRITERIA:
1. SPAM: Commercial advertisements, repetitive nonsense, or links to external non-academic services.
2. ABUSE: Hate speech, harassment, profanity, or bullying.
3. IRRELEVANT: Content that has nothing to do with academics, school, college, or learning (e.g., dating advice, movie reviews, casual non-educational chat).

Analyze carefully. If the content is academic but poorly written, it is still "safe" (the quality check flow handles clarity). Only reject if it violates the criteria above.`,
});

const moderateContentFlow = ai.defineFlow(
  {
    name: 'moderateContentFlow',
    inputSchema: ModerationInputSchema,
    outputSchema: ModerationOutputSchema,
  },
  async (input) => {
    const {output} = await moderationPrompt(input);
    return output!;
  }
);
