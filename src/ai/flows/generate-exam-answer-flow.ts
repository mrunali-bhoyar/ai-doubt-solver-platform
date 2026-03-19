'use server';
/**
 * @fileOverview A Genkit flow for generating exam-ready academic answers.
 *
 * - generateExamAnswer - A function that structures an answer for maximum marks.
 * - ExamAnswerInput - The input type for the function.
 * - ExamAnswerOutput - The return type for the function.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const ExamAnswerInputSchema = z.object({
  originalAnswer: z.string().describe('The original explanation to be formatted for an exam.'),
  subject: z.string().optional().describe('The academic subject category.'),
});
export type ExamAnswerInput = z.infer<typeof ExamAnswerInputSchema>;

const ExamAnswerOutputSchema = z.object({
  examAnswer: z.string().describe('The professionally structured exam-ready answer.'),
});
export type ExamAnswerOutput = z.infer<typeof ExamAnswerOutputSchema>;

export async function generateExamAnswer(
  input: ExamAnswerInput
): Promise<ExamAnswerOutput> {
  return withAIRetry(() => generateExamAnswerFlow(input), input.originalAnswer);
}

const prompt = ai.definePrompt({
  name: 'generateExamAnswerPrompt',
  input: {schema: ExamAnswerInputSchema},
  output: {schema: ExamAnswerOutputSchema},
  prompt: `You are an expert academic examiner. Your task is to rewrite the following answer into a "Perfect Exam Response" format that would earn 100% marks.

STRICT STRUCTURE REQUIREMENTS:
1. TITLE: A formal academic heading.
2. DEFINITION/INTRODUCTION: A concise opening statement.
3. KEY POINTS (BULLETED): The core concepts or steps, using technical terminology. Highlight keywords in bold.
4. FORMULAS/DIAGRAM REFS: Include any relevant formulas or mentions of where a diagram would be essential.
5. CONCLUSION: A summary sentence that directly answers the exam question.

Original Content:
{{{originalAnswer}}}

Subject: {{{subject}}}

Provide the formatted Exam-Ready answer below:`,
});

const generateExamAnswerFlow = ai.defineFlow(
  {
    name: 'generateExamAnswerFlow',
    inputSchema: ExamAnswerInputSchema,
    outputSchema: ExamAnswerOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
