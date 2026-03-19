'use server';
/**
 * @fileOverview A Genkit flow for explaining complex concepts in a simplified 'Explain Like I'm 5' mode.
 *
 * - explainLikeIm5 - A function that handles the explanation process.
 * - ExplainLikeIm5Input - The input type for the explainLikeIm5 function.
 * - ExplainLikeIm5Output - The return type for the explainLikeIm5 function.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const ExplainLikeIm5InputSchema = z.object({
  concept: z.string().describe('The complex concept to be explained.'),
});
export type ExplainLikeIm5Input = z.infer<typeof ExplainLikeIm5InputSchema>;

const ExplainLikeIm5OutputSchema = z.object({
  explanation: z
    .string()
    .describe('The explanation of the concept in simple, accessible language.'),
});
export type ExplainLikeIm5Output = z.infer<typeof ExplainLikeIm5OutputSchema>;

export async function explainLikeIm5(
  input: ExplainLikeIm5Input
): Promise<ExplainLikeIm5Output> {
  return withAIRetry(() => explainLikeIm5Flow(input), input.concept);
}

const prompt = ai.definePrompt({
  name: 'explainLikeIm5Prompt',
  input: {schema: ExplainLikeIm5InputSchema},
  output: {schema: ExplainLikeIm5OutputSchema},
  prompt: `Explain the following concept like I'm 5 years old. Use simple words and analogies a child would understand.\n\nConcept: {{{concept}}}\n\nExplanation:`,
});

const explainLikeIm5Flow = ai.defineFlow(
  {
    name: 'explainLikeIm5Flow',
    inputSchema: ExplainLikeIm5InputSchema,
    outputSchema: ExplainLikeIm5OutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
