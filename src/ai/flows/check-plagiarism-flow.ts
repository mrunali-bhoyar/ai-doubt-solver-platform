'use server';
/**
 * @fileOverview A Genkit flow for detecting plagiarism and duplicate answers.
 *
 * - checkPlagiarism - A function that compares a new answer against existing ones.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const PlagiarismInputSchema = z.object({
  newAnswer: z.string().describe('The new answer text to be checked.'),
  existingAnswers: z.array(z.string()).describe('A list of existing answers for the same question.'),
});

const PlagiarismOutputSchema = z.object({
  isPlagiarized: z.boolean().describe('Whether the answer is a duplicate or highly similar to existing ones.'),
  similarityScore: z.number().min(0).max(100).describe('The highest similarity percentage found (0-100).'),
  reason: z.string().optional().describe('Brief explanation of why it was flagged as plagiarism.'),
});

export async function checkPlagiarism(input: {newAnswer: string, existingAnswers: string[]}) {
  const result = await withAIRetry(() => checkPlagiarismFlow(input));
  if (typeof result === 'string') {
    return { isPlagiarized: false, similarityScore: 0 };
  }
  return result;
}

const plagiarismPrompt = ai.definePrompt({
  name: 'plagiarismPrompt',
  input: {schema: PlagiarismInputSchema},
  output: {schema: PlagiarismOutputSchema},
  prompt: `You are an academic integrity bot. Your task is to detect plagiarism or direct copying between answers on a doubt-solving platform.

NEW ANSWER TO CHECK:
"""
{{{newAnswer}}}
"""

EXISTING ANSWERS FOR COMPARISON:
{{#each existingAnswers}}
---
{{{this}}}
{{/each}}

INSTRUCTIONS:
1. Compare the "NEW ANSWER" against each "EXISTING ANSWER".
2. If the new answer is essentially a word-for-word copy, a slight rephrasing, or uses the exact same structure and logic without adding unique value, flag it as plagiarized.
3. Calculate a similarity score (0-100). A score above 80 usually indicates a violation.
4. If the new answer provides a genuinely different explanation, even if it reaches the same conclusion, it is NOT plagiarized.
5. Provide a verdict and the highest similarity score found.`,
});

const checkPlagiarismFlow = ai.defineFlow(
  {
    name: 'checkPlagiarismFlow',
    inputSchema: PlagiarismInputSchema,
    outputSchema: PlagiarismOutputSchema,
  },
  async (input) => {
    // If no existing answers, it can't be plagiarism
    if (input.existingAnswers.length === 0) {
      return { isPlagiarized: false, similarityScore: 0 };
    }
    const {output} = await plagiarismPrompt(input);
    return output!;
  }
);
