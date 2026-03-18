'use server';
/**
 * @fileOverview A conversational AI Study Buddy flow.
 *
 * - aiStudyBuddyChat - A function that handles continuous tutoring dialogues.
 * - AIStudyBuddyInput - The input type including message history.
 * - AIStudyBuddyOutput - The AI's response text.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const MessageSchema = z.object({
  role: z.enum(['user', 'model']),
  content: z.array(z.object({ text: z.string() })),
});

const AIStudyBuddyInputSchema = z.object({
  history: z.array(MessageSchema).describe('The conversation history.'),
  message: z.string().describe('The new message from the student.'),
});
export type AIStudyBuddyInput = z.infer<typeof AIStudyBuddyInputSchema>;

const AIStudyBuddyOutputSchema = z.object({
  response: z.string().describe('The helpful, encouraging response from the AI tutor.'),
});
export type AIStudyBuddyOutput = z.infer<typeof AIStudyBuddyOutputSchema>;

/**
 * Robust wrapper for conversational AI Study Buddy with retry logic.
 */
export async function aiStudyBuddyChat(input: AIStudyBuddyInput): Promise<AIStudyBuddyOutput> {
  return withAIRetry(() => aiStudyBuddyChatFlow(input));
}

const studyBuddyPrompt = ai.definePrompt({
  name: 'studyBuddyPrompt',
  input: { schema: AIStudyBuddyInputSchema },
  model: 'googleai/gemini-1.5-flash',
  system: `You are "SmartBuddy", an expert personal academic tutor. 
Your goal is to guide students through complex topics, help them solve problems, and encourage deep understanding.

PERSONALITY:
- Encouraging, patient, and professional.
- Uses analogies to explain difficult concepts.
- Asks follow-up questions to check student's understanding (Socratic method).
- Never just gives the final answer immediately if it's a multi-step problem; guide them step-by-step.
- If asked something non-academic, politely steer the conversation back to learning.

FORMATTING:
- Use Markdown for bold text, lists, and code snippets.
- Keep responses concise but thorough.`,
  prompt: '{{{message}}}',
});

const aiStudyBuddyChatFlow = ai.defineFlow(
  {
    name: 'aiStudyBuddyChatFlow',
    inputSchema: AIStudyBuddyInputSchema,
    outputSchema: AIStudyBuddyOutputSchema,
  },
  async input => {
    const response = await ai.generate({
      model: 'googleai/gemini-1.5-flash',
      prompt: studyBuddyPrompt(input),
      history: input.history,
    });

    return { response: response.text || "I'm sorry, I couldn't process that. Can you rephrase your question?" };
  }
);
