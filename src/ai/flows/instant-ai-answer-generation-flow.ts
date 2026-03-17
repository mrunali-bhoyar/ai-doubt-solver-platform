'use server';
/**
 * @fileOverview This file defines a Genkit flow for generating instant AI-powered academic answers.
 *
 * - instantAIAnswerGeneration - A function that handles the AI-generated answer process.
 * - InstantAIAnswerGenerationInput - The input type for the instantAIAnswerGeneration function.
 * - InstantAIAnswerGenerationOutput - The return type for the instantAIAnswerGeneration function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const InstantAIAnswerGenerationInputSchema = z.object({
  questionText:
    z.string().describe('The academic question asked by the student.'),
  questionImage:
    z.string().optional().describe(
      "An optional photo related to the question, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  subject:
    z.string().optional().describe(
      'The academic subject of the question (e.g., Math, Science, Programming). This helps the AI focus its answer.'
    ),
});
export type InstantAIAnswerGenerationInput =
  z.infer<typeof InstantAIAnswerGenerationInputSchema>;

const InstantAIAnswerGenerationOutputSchema = z.object({
  answer:
    z.string().describe('The clear, step-by-step AI-generated answer to the academic question.'),
});
export type InstantAIAnswerGenerationOutput =
  z.infer<typeof InstantAIAnswerGenerationOutputSchema>;

export async function instantAIAnswerGeneration(
  input: InstantAIAnswerGenerationInput
): Promise<InstantAIAnswerGenerationOutput> {
  return instantAIAnswerGenerationFlow(input);
}

const instantAIAnswerGenerationPrompt = ai.definePrompt({
  name: 'instantAIAnswerGenerationPrompt',
  input: {schema: InstantAIAnswerGenerationInputSchema},
  output: {schema: InstantAIAnswerGenerationOutputSchema},
  prompt: `You are an expert academic tutor. Your task is to provide a clear, concise, step-by-step, and accurate answer to the academic question provided.
Explain the concepts thoroughly, breaking down complex ideas into understandable steps.

Question: {{{questionText}}}
{{#if subject}}
Subject: {{{subject}}}
{{/if}}
{{#if questionImage}}
Image: {{media url=questionImage}}
{{/if}}

Provide your answer in a detailed, step-by-step format.`,
});

const instantAIAnswerGenerationFlow = ai.defineFlow(
  {
    name: 'instantAIAnswerGenerationFlow',
    inputSchema: InstantAIAnswerGenerationInputSchema,
    outputSchema: InstantAIAnswerGenerationOutputSchema,
  },
  async (input) => {
    const {output} = await instantAIAnswerGenerationPrompt(input);
    return output!;
  }
);
