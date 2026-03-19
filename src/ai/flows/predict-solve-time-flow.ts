'use server';
/**
 * @fileOverview A Genkit flow for predicting the time required to solve an academic doubt.
 *
 * - predictSolveTime - A function that estimates solving duration in minutes.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const PredictSolveTimeInputSchema = z.object({
  title: z.string().describe('The title of the question.'),
  description: z.string().describe('The detailed description of the question.'),
});

const PredictSolveTimeOutputSchema = z.object({
  estimatedMinutes: z.number().describe('Estimated time to solve in minutes.'),
  reasoning: z.string().describe('Brief reasoning for the time estimate.'),
});

export async function predictSolveTime(input: z.infer<typeof PredictSolveTimeInputSchema>) {
  const result = await withAIRetry(() => predictSolveTimeFlow(input));
  if (typeof result === 'string') {
    return { estimatedMinutes: 10, reasoning: "Default time estimate applied." };
  }
  return result;
}

const prompt = ai.definePrompt({
  name: 'predictSolveTimePrompt',
  input: {schema: PredictSolveTimeInputSchema},
  output: {schema: PredictSolveTimeOutputSchema},
  prompt: `You are an expert academic time estimator. Analyze the complexity of the following academic doubt and predict how many minutes it would take a qualified student or teacher to provide a complete, correct answer.

QUESTION:
Title: {{{title}}}
Description: {{{description}}}

ESTIMATION GUIDELINES:
- Simple conceptual questions: 2-5 minutes.
- Standard multi-step mathematical problems: 5-10 minutes.
- Complex proofs, code debugging, or analytical essays: 10-25 minutes.
- Research-intensive or highly advanced competitive exam level: 25-45 minutes.

Provide the estimated minutes and a concise reasoning.`,
});

const predictSolveTimeFlow = ai.defineFlow(
  {
    name: 'predictSolveTimeFlow',
    inputSchema: PredictSolveTimeInputSchema,
    outputSchema: PredictSolveTimeOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
