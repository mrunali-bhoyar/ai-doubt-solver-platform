'use server';
/**
 * @fileOverview A Genkit flow for translating academic content into multiple languages.
 * 
 * - translateContent - A function that translates text into English, Hindi, or Marathi.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const TranslateInputSchema = z.object({
  text: z.string().describe('The academic content to be translated.'),
  targetLanguage: z.enum(['english', 'hindi', 'marathi']).describe('The language to translate into.'),
});

const TranslateOutputSchema = z.object({
  translatedText: z.string().describe('The translated content.'),
});

/**
 * Robust wrapper for translation with retry logic.
 * Ensures the result matches the expected object structure even if fallback occurs.
 */
export async function translateContent(input: {text: string, targetLanguage: 'english' | 'hindi' | 'marathi'}) {
  const result = await withAIRetry(() => translateContentFlow(input), input.text);
  
  // If withAIRetry returns a string fallback, wrap it in the expected object structure
  if (typeof result === 'string') {
    return { translatedText: result };
  }
  
  return result as z.infer<typeof TranslateOutputSchema>;
}

const translatePrompt = ai.definePrompt({
  name: 'translatePrompt',
  input: {schema: TranslateInputSchema},
  output: {schema: TranslateOutputSchema},
  prompt: `You are a professional academic translator. Your goal is to translate the following academic content accurately into {{{targetLanguage}}}.

REQUIREMENTS:
1. Maintain all technical terms and academic formulas in their standard representation (usually English/Latin scripts for math/science).
2. Ensure the tone remains professional and educational.
3. Preserve all Markdown formatting, headings, and bullet points.
4. For Hindi and Marathi, use the Devanagari script correctly.
5. If the content is already in the target language, return it as is.

CONTENT TO TRANSLATE:
"""
{{{text}}}
"""

Translated Content:`,
});

const translateContentFlow = ai.defineFlow(
  {
    name: 'translateContentFlow',
    inputSchema: TranslateInputSchema,
    outputSchema: TranslateOutputSchema,
  },
  async (input) => {
    const {output} = await translatePrompt(input);
    return output!;
  }
);
