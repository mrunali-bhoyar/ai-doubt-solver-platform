'use server';
/**
 * @fileOverview A Genkit flow for detecting academic question difficulty.
 *
 * - detectDifficulty - A function that classifies a question as easy, medium, or hard.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const DetectDifficultyInputSchema = z.object({
  title: z.string().describe('The title of the question.'),
  description: z.string().describe('The detailed description of the question.'),
});

const DetectDifficultyOutputSchema = z.object({
  difficulty: z.enum(['easy', 'medium', 'hard']).describe('The classified difficulty level.'),
  reasoning: z.string().describe('Brief reasoning for this classification.'),
});

export async function detectDifficulty(input: z.infer<typeof DetectDifficultyInputSchema>) {
  const result = await withAIRetry(() => detectDifficultyFlow(input));
  if (typeof result === 'string') {
    return { difficulty: 'medium' as const, reasoning: "Default difficulty applied during service peak." };
  }
  return result;
}

const prompt = ai.definePrompt({
  name: 'detectDifficultyPrompt',
  input: {schema: DetectDifficultyInputSchema},
  output: {schema: DetectDifficultyOutputSchema},
  prompt: `You are an expert academic evaluator. Analyze the complexity of the following academic doubt and assign a difficulty level.

QUESTION:
Title: {{{title}}}
Description: {{{description}}}

CLASSIFICATION CRITERIA:
- EASY: Fundamental concepts, single-step solutions, or introductory topics.
- MEDIUM: Requires multi-step reasoning, combination of concepts, or intermediate application.
- HARD: Highly complex, abstract theories, advanced mathematical proofs, or challenging competitive exam level.

Provide the difficulty and a concise reasoning.`,
});

const detectDifficultyFlow = ai.defineFlow(
  {
    name: 'detectDifficultyFlow',
    inputSchema: DetectDifficultyInputSchema,
    outputSchema: DetectDifficultyOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
