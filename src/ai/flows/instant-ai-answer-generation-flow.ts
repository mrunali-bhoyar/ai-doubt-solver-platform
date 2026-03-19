'use server';
/**
 * @fileOverview This file defines a Genkit flow for generating instant AI-powered academic answers.
 *
 * - instantAIAnswerGeneration - A function that handles the AI-generated answer process.
 * - InstantAIAnswerGenerationInput - The input type for the instantAIAnswerGeneration function.
 * - InstantAIAnswerGenerationOutput - The return type for the instantAIAnswerGeneration function.
 */

import {ai, withAIRetry} from '@/ai/genkit';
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

/**
 * Robust wrapper for instant AI answer generation with retry logic and keyword fallback.
 */
export async function instantAIAnswerGeneration(
  input: InstantAIAnswerGenerationInput
): Promise<InstantAIAnswerGenerationOutput> {
  return withAIRetry(() => instantAIAnswerGenerationFlow(input), input.questionText);
}

const instantAIAnswerGenerationPrompt = ai.definePrompt({
  name: 'instantAIAnswerGenerationPrompt',
  input: {schema: InstantAIAnswerGenerationInputSchema},
  output: {schema: InstantAIAnswerGenerationOutputSchema},
  prompt: `You are an expert academic tutor. Your task is to provide a clear, professional, and highly accurate answer to the academic question provided.

STRICT REQUIREMENTS:
1. Always provide a structured STEP-BY-STEP explanation.
2. Use clear headings for each step (e.g., "Step 1: Understand the core concept").
3. Include relevant formulas or logical axioms where applicable.
4. Conclude with a "Final Conclusion" or "Key takeaway" section.
5. If the subject is Programming, include code comments explaining the logic.

Question: {{{questionText}}}
{{#if subject}}
Subject Area: {{{subject}}}
{{/if}}
{{#if questionImage}}
Reference Image Provided: {{media url=questionImage}}
{{/if}}

Provide your comprehensive, step-by-step solution below:`,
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
