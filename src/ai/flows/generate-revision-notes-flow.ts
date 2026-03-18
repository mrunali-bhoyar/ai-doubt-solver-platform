'use server';
/**
 * @fileOverview A Genkit flow for generating structured revision notes from academic answers.
 *
 * - generateRevisionNotes - A function that handles the notes generation process.
 * - GenerateRevisionNotesInput - The input type for the generateRevisionNotes function.
 * - GenerateRevisionNotesOutput - The return type for the generateRevisionNotes function.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateRevisionNotesInputSchema = z.object({
  answerText: z.string().describe('The academic answer text to be converted into notes.'),
  title: z.string().describe('The original question title for context.'),
});
export type GenerateRevisionNotesInput = z.infer<typeof GenerateRevisionNotesInputSchema>;

const GenerateRevisionNotesOutputSchema = z.object({
  revisionNotes: z.array(z.string()).describe('A list of concise, bullet-point revision notes.'),
  keyTerms: z.array(z.object({
    term: z.string(),
    definition: z.string()
  })).optional().describe('Important terms and their definitions found in the text.'),
});
export type GenerateRevisionNotesOutput = z.infer<typeof GenerateRevisionNotesOutputSchema>;

export async function generateRevisionNotes(
  input: GenerateRevisionNotesInput
): Promise<GenerateRevisionNotesOutput> {
  return withAIRetry(() => generateRevisionNotesFlow(input));
}

const prompt = ai.definePrompt({
  name: 'generateRevisionNotesPrompt',
  input: {schema: GenerateRevisionNotesInputSchema},
  output: {schema: GenerateRevisionNotesOutputSchema},
  prompt: `You are an academic content editor. Your task is to transform a detailed answer into structured revision notes.

Goal: Help a student quickly review for an exam.

Input Title: {{{title}}}
Input Answer: {{{answerText}}}

Requirements:
1. Extract the most important concepts as bullet points.
2. Keep each note concise and focused on a single logical point.
3. Identify any key formulas, dates, or technical terms and provide their definitions.
4. Ignore conversational filler or redundant explanations.

Provide the output in a structured revision format.`,
});

const generateRevisionNotesFlow = ai.defineFlow(
  {
    name: 'generateRevisionNotesFlow',
    inputSchema: GenerateRevisionNotesInputSchema,
    outputSchema: GenerateRevisionNotesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
