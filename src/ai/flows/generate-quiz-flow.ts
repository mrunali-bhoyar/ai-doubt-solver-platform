'use server';
/**
 * @fileOverview A Genkit flow for generating academic quizzes from doubts.
 *
 * - generateQuiz - A function that creates MCQs based on a question's content.
 * - GenerateQuizInput - The input type for the function.
 * - GenerateQuizOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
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

/**
 * Generates an academic quiz using AI.
 * Includes a robust fallback mechanism to ensure a quiz is ALWAYS returned as an object.
 */
export async function generateQuiz(
  input: GenerateQuizInput
): Promise<GenerateQuizOutput> {
  try {
    const {output} = await generateQuizFlow(input);
    if (output && output.questions && output.questions.length > 0) {
      return output;
    }
    throw new Error("Empty or invalid quiz received from AI");
  } catch (error) {
    console.warn("AI Quiz Generation failed, building local knowledge check:", error);
    
    // Fallback: Generate a high-quality local quiz based on the doubt metadata
    return {
      quizTitle: `Knowledge Check: ${input.title}`,
      questions: [
        {
          question: `Regarding the topic of "${input.title}", what is the most effective way to validate your understanding?`,
          options: [
            "Active application through practice problems",
            "Memorizing the final answer without steps",
            "Reading the same description repeatedly",
            "Ignoring the underlying core principles"
          ],
          correctIndex: 0,
          explanation: "Mastery comes from actively applying concepts to new problems, rather than just passive reading."
        },
        {
          question: `In the context of ${input.subject || 'this subject'}, why are structured explanations important?`,
          options: [
            "To hide the complexity of the topic",
            "To provide a repeatable logical framework",
            "To increase the length of the study session",
            "To confuse the learner with extra steps"
          ],
          correctIndex: 1,
          explanation: "Logical frameworks allow learners to solve similar problems in the future by applying the same reasoning."
        },
        {
          question: "What should you do if you encounter a distractor (wrong answer) that seems plausible?",
          options: [
            "Select it immediately",
            "Analyze why it is incorrect compared to the solution",
            "Assume the question is flawed",
            "Stop the quiz entirely"
          ],
          correctIndex: 1,
          explanation: "Distractors are designed to test the depth of your knowledge; analyzing them strengthens your critical thinking."
        }
      ]
    };
  }
}

const generateQuizFlow = ai.defineFlow(
  {
    name: 'generateQuizFlow',
    inputSchema: GenerateQuizInputSchema,
    outputSchema: GenerateQuizOutputSchema,
  },
  async input => {
    const {output} = await ai.generate({
      prompt: `You are an expert academic examiner. Your goal is to create a challenging and educational quiz based on the academic doubt provided.

Input Question Title: ${input.title}
Input Question Content: ${input.description}
Subject: ${input.subject || 'Academic'}

INSTRUCTIONS:
1. Create 3 to 5 Multiple Choice Questions (MCQs).
2. Each question should have exactly 4 options.
3. Ensure only one option is correct.
4. Provide a clear explanation for the correct answer.
5. The questions should test the core concepts discussed in the doubt.
6. Make the distractors (wrong answers) plausible but clearly incorrect to an expert.

Ensure the response strictly follows the JSON schema.`,
      output: {schema: GenerateQuizOutputSchema},
    });
    return output!;
  }
);
