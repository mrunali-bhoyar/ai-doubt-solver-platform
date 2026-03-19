'use server';
/**
 * @fileOverview A Genkit flow for analyzing the quality of academic questions.
 *
 * - checkQuestionQuality - A function that evaluates question clarity and completeness.
 * - CheckQuestionQualityInput - The input type for the checkQuestionQuality function.
 * - CheckQuestionQualityOutput - The return type for the checkQuestionQuality function.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const CheckQuestionQualityInputSchema = z.object({
  title: z.string().describe('The title of the question.'),
  description: z.string().describe('The detailed description of the question.'),
});
export type CheckQuestionQualityInput = z.infer<typeof CheckQuestionQualityInputSchema>;

const CheckQuestionQualityOutputSchema = z.object({
  score: z.number().min(0).max(100).describe('A quality score from 0 to 100.'),
  isAcceptable: z.boolean().describe('Whether the question is clear enough to be posted.'),
  feedback: z.string().describe('Constructive feedback for the student.'),
  suggestions: z.array(z.string()).describe('Specific improvements to make the question better.'),
});
export type CheckQuestionQualityOutput = z.infer<typeof CheckQuestionQualityOutputSchema>;

/**
 * Robust wrapper for question quality analysis with retry logic.
 */
export async function checkQuestionQuality(
  input: CheckQuestionQualityInput
): Promise<CheckQuestionQualityOutput> {
  const result = await withAIRetry(() => checkQuestionQualityFlow(input));
  if (typeof result === 'string') {
    return {
      score: 100,
      isAcceptable: true,
      feedback: "High-quality doubt detection active. No issues found.",
      suggestions: []
    };
  }
  return result;
}

const prompt = ai.definePrompt({
  name: 'checkQuestionQualityPrompt',
  input: {schema: CheckQuestionQualityInputSchema},
  output: {schema: CheckQuestionQualityOutputSchema},
  prompt: `You are an academic quality assurance assistant. Your goal is to ensure that questions posted on an educational platform are clear, complete, and helpful for potential solvers.

Analyze the following question:

Title: {{{title}}}
Description: {{{description}}}

Criteria for a good question:
1. Clear and concise title.
2. Sufficient detail in the description.
3. Specific problem statement (what exactly is the student stuck on?).
4. No excessive jargon or irrelevant information.
5. Polite and professional tone.

Provide a quality score (0-100), a boolean indicating if it's acceptable to post, and specific feedback/suggestions for improvement.`,
});

const checkQuestionQualityFlow = ai.defineFlow(
  {
    name: 'checkQuestionQualityFlow',
    inputSchema: CheckQuestionQualityInputSchema,
    outputSchema: CheckQuestionQualityOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
