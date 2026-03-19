'use server';
/**
 * @fileOverview A Genkit flow for generating personalized study schedules.
 *
 * - generateStudyPlan - A function that creates a study roadmap based on exam dates and weak areas.
 * - StudyPlanInput - The input type for the function.
 * - StudyPlanOutput - The return type for the function.
 */

import {ai, withAIRetry} from '@/ai/genkit';
import {z} from 'genkit';

const StudyPlanInputSchema = z.object({
  examDate: z.string().describe('The date of the upcoming exam.'),
  weakSubjects: z.array(z.string()).describe('List of subjects the student is struggling with.'),
  userName: z.string().optional(),
});
export type StudyPlanInput = z.infer<typeof StudyPlanInputSchema>;

const DailyTaskSchema = z.object({
  day: z.string().describe('The relative day (e.g., "Day 1", "Next Monday").'),
  focus: z.string().describe('The primary subject or topic to study.'),
  tasks: z.array(z.string()).describe('Specific actions or chapters to cover.'),
  duration: z.string().describe('Recommended time to spend.'),
});

const StudyPlanOutputSchema = z.object({
  planTitle: z.string().describe('A catchy name for the study plan.'),
  daysRemaining: z.number().describe('Calculated days until the exam.'),
  subjectWeightage: z.array(z.object({
    subject: z.string(),
    percentage: z.number().describe('Calculated priority percentage (0-100) based on perceived difficulty and exam proximity.')
  })).describe('An analytic breakdown of which subjects need the most focus.'),
  schedule: z.array(DailyTaskSchema).describe('A structured day-by-day roadmap.'),
  expertTips: z.array(z.string()).describe('General advice for exam success.'),
});
export type StudyPlanOutput = z.infer<typeof StudyPlanOutputSchema>;

export async function generateStudyPlan(
  input: StudyPlanInput
): Promise<StudyPlanOutput> {
  return withAIRetry(() => generateStudyPlanFlow(input));
}

const prompt = ai.definePrompt({
  name: 'generateStudyPlanPrompt',
  input: {schema: StudyPlanInputSchema},
  output: {schema: StudyPlanOutputSchema},
  prompt: `You are an expert academic counselor and time-management coach. 

Create a comprehensive, analytic study roadmap for {{{userName}}} for their upcoming exam on {{{examDate}}}.

Their weak subjects are: 
{{#each weakSubjects}}
  - {{{this}}}
{{/each}}

INSTRUCTIONS:
1. Calculate how many days are left from today until {{{examDate}}}.
2. Provide a structured plan for the first 7 days (or the remaining days if less than 7).
3. ANALYTIC WEIGHTAGE: Assign a percentage priority to each weak subject based on its likely complexity and the time remaining. Ensure the sum is 100%.
4. STRATEGIC ROADMAP: Prioritize the "Weak Subjects" early in the schedule when focus is highest.
5. Include specific, actionable tasks like "Solve 5 practice problems", "Review formulas for Chapter 2", or "Draw 3 diagrams".
6. Provide 3 high-impact "Expert Tips" specifically for handling exam stress and long study sessions.
7. Keep the tone professional, motivating, and highly organized.`,
});

const generateStudyPlanFlow = ai.defineFlow(
  {
    name: 'generateStudyPlanFlow',
    inputSchema: StudyPlanInputSchema,
    outputSchema: StudyPlanOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
