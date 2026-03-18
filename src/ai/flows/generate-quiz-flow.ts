'use server';
/**
 * @fileOverview A Genkit flow for generating academic quizzes from doubts.
 *
 * - generateQuiz - A function that creates MCQs based on a question's content.
 * - GenerateQuizInput - The input type for the function.
 * - GenerateQuizOutput - The return type for the function.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const QuizQuestionSchema = z.object({
  question: z.string().describe('The quiz question text.'),
  options: z.array(z.string()).length(4).describe('Exactly 4 multiple choice options.'),
  correctIndex: z.number().min(0).max(3).describe('The index of the correct answer in the options array (0-3).'),
  explanation: z.string().describe('A brief explanation of why the answer is correct.'),
});

const GenerateQuizInputSchema = z.object({
  title: z.string().describe('The title of the original academic question.'),
  description: z.string().describe('The content of the original academic question.'),
  subject: z.string().optional().describe('The academic subject category.'),
});
export type GenerateQuizInput = z.infer<typeof GenerateQuizInputSchema>;

const GenerateQuizOutputSchema = z.object({
  quizTitle: z.string().describe('A catchy title for the quiz.'),
  questions: z.array(QuizQuestionSchema).describe('A list of 3-5 high-quality MCQs.'),
});
export type GenerateQuizOutput = z.infer<typeof GenerateQuizOutputSchema>;

export async function generateQuiz(
  input: GenerateQuizInput
): Promise<GenerateQuizOutput> {
  return withAIRetry(() => generateQuizFlow(input));
}

const prompt = ai.definePrompt({
  name: 'generateQuizPrompt',
  input: {schema: GenerateQuizInputSchema},
  output: {schema: GenerateQuizOutputSchema},
  prompt: `You are an expert academic examiner. Your goal is to create a challenging and educational quiz based on the academic doubt provided.

Input Question Title: {{{title}}}
Input Question Content: {{{description}}}
Subject: {{{subject}}}

Instructions:
1. Create 3 to 5 Multiple Choice Questions (MCQs).
2. Each question should have exactly 4 options.
3. Ensure only one option is correct.
4. Provide a clear explanation for the correct answer.
5. The questions should test the core concepts discussed in the doubt.
6. Make the distractors (wrong answers) plausible but clearly incorrect to an expert.

Provide the quiz in a structured format.`,
});

const generateQuizFlow = ai.defineFlow(
  {
    name: 'generateQuizFlow',
    inputSchema: GenerateQuizInputSchema,
    outputSchema: GenerateQuizOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
