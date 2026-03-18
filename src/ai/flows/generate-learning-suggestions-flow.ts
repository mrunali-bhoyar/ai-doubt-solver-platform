'use server';
/**
 * @fileOverview A Genkit flow for generating personalized learning suggestions.
 *
 * - generateLearningSuggestions - A function that analyzes user stats and provides tips.
 * - LearningSuggestionsInput - The input type for the function.
 * - LearningSuggestionsOutput - The return type for the function.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const CategoryStatsSchema = z.object({
  category: z.string(),
  count: z.number(),
});

const LearningSuggestionsInputSchema = z.object({
  userName: z.string(),
  points: z.number(),
  questionsAsked: z.array(CategoryStatsSchema),
  answersGiven: z.number(),
  unsolvedQuestionsCount: z.number(),
});
export type LearningSuggestionsInput = z.infer<typeof LearningSuggestionsInputSchema>;

const LearningSuggestionsOutputSchema = z.object({
  suggestions: z.array(z.string()).describe('A list of actionable study suggestions.'),
  focusArea: z.string().describe('The primary subject the user should focus on.'),
  motivationMessage: z.string().describe('A short, encouraging message for the student.'),
  strengths: z.array(z.string()).describe('Identified subjects or behaviors where the user is performing well.'),
});
export type LearningSuggestionsOutput = z.infer<typeof LearningSuggestionsOutputSchema>;

export async function generateLearningSuggestions(
  input: LearningSuggestionsInput
): Promise<LearningSuggestionsOutput> {
  return withAIRetry(() => generateLearningSuggestionsFlow(input));
}

const prompt = ai.definePrompt({
  name: 'generateLearningSuggestionsPrompt',
  input: {schema: LearningSuggestionsInputSchema},
  output: {schema: LearningSuggestionsOutputSchema},
  prompt: `You are a personalized AI academic coach for {{{userName}}}.

Based on the following user activity data, provide a tailored learning strategy:

- Points: {{{points}}}
- Questions Asked (by category): 
{{#each questionsAsked}}
  - {{{category}}}: {{{count}}}
{{/each}}
- Answers Given: {{{answersGiven}}}
- Unsolved Doubts: {{{unsolvedQuestionsCount}}}

Your goal:
1. Identify "Weak Subjects" based on where they ask the most questions.
2. Identify "Strengths" if they have high points or many answers given.
3. Provide 3-4 specific, actionable suggestions (e.g., "You should practice Algebra more as 60% of your doubts are in Math").
4. Keep the tone encouraging, professional, and data-driven.`,
});

const generateLearningSuggestionsFlow = ai.defineFlow(
  {
    name: 'generateLearningSuggestionsFlow',
    inputSchema: LearningSuggestionsInputSchema,
    outputSchema: LearningSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
