'use server';
/**
 * @fileOverview A multimodal AI flow for extracting academic text from images.
 *
 * - extractTextFromImage - A function that handles image OCR and extraction.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractTextFromImageInputSchema = z.object({
  imageDataUri: z
    .string()
    .describe(
      "A photo of an academic problem, as a data URI. Format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});

const ExtractTextFromImageOutputSchema = z.object({
  text: z.string().describe('The extracted text, formulas, and question content from the image.'),
});

export async function extractTextFromImage(input: {imageDataUri: string}) {
  return withAIRetry(() => extractTextFromImageFlow(input));
}

const extractTextFromImageFlow = ai.defineFlow(
  {
    name: 'extractTextFromImageFlow',
    inputSchema: ExtractTextFromImageInputSchema,
    outputSchema: ExtractTextFromImageOutputSchema,
  },
  async (input) => {
    const {output} = await ai.generate({
      model: 'googleai/gemini-1.5-flash',
      prompt: [
        {media: {url: input.imageDataUri}},
        {text: "You are a professional academic OCR assistant. Extract all text, mathematical formulas, and problem statements from this image. Provide the output as clean, formatted text. Do not include any introductory or concluding remarks, just the extracted content."},
      ],
      output: {schema: ExtractTextFromImageOutputSchema},
    });
    return output!;
  }
);
