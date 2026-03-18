'use server';
/**
 * @fileOverview This file defines a Genkit flow for summarizing long academic answers.
 *
 * - aiAnswerSummarization - A function that handles the summarization of an answer.
 * - AiAnswerSummarizationInput - The input type for the aiAnswerSummarization function.
 * - AiAnswerSummarizationOutput - The return type for the aiAnswerSummarization function.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const AiAnswerSummarizationInputSchema = z.object({
  answerText: z.string().describe('The long answer text to be summarized.'),
});
export type AiAnswerSummarizationInput = z.infer<typeof AiAnswerSummarizationInputSchema>;

const AiAnswerSummarizationOutputSchema = z.object({
  summary: z.string().describe('The concise summary of the provided answer text.'),
});
export type AiAnswerSummarizationOutput = z.infer<typeof AiAnswerSummarizationOutputSchema>;

export async function aiAnswerSummarization(input: AiAnswerSummarizationInput): Promise<AiAnswerSummarizationOutput> {
  return withAIRetry(() => aiAnswerSummarizationFlow(input));
}

const aiAnswerSummarizationPrompt = ai.definePrompt({
  name: 'aiAnswerSummarizationPrompt',
  input: {schema: AiAnswerSummarizationInputSchema},
  output: {schema: AiAnswerSummarizationOutputSchema},
  prompt: `You are an AI assistant specialized in academic content. Your task is to summarize a given academic answer concisely, highlighting the main points and key takeaways.

Summarize the following answer:

Answer: {{{answerText}}}`,
});

const aiAnswerSummarizationFlow = ai.defineFlow(
  {
    name: 'aiAnswerSummarizationFlow',
    inputSchema: AiAnswerSummarizationInputSchema,
    outputSchema: AiAnswerSummarizationOutputSchema,
  },
  async input => {
    const {output} = await aiAnswerSummarizationPrompt(input);
    return output!;
  }
);
