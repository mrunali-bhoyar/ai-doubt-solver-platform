'use server';
/**
 * @fileOverview A Genkit flow for generating personalized study schedules.
 *
 * - generateStudyPlan - A function that creates a study roadmap based on exam dates and weak areas.
 * - StudyPlanInput - The input type for the function.
 * - StudyPlanOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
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

/**
 * Generates an analytic study roadmap. 
 * Includes a local fallback engine to ensure a roadmap is ALWAYS returned even if the AI fails.
 */
export async function generateStudyPlan(
  input: StudyPlanInput
): Promise<StudyPlanOutput> {
  try {
    const {output} = await generateStudyPlanFlow(input);
    if (output && output.schedule && output.schedule.length > 0) {
      return output;
    }
    throw new Error("Empty roadmap received");
  } catch (error) {
    console.error("AI Study Plan failed, building fallback roadmap:", error);
    
    // Fallback Logic: Generate a data-driven 7-day roadmap if AI is offline
    const totalSubjects = input.weakSubjects.length || 1;
    const weight = Math.floor(100 / totalSubjects);
    
    return {
      planTitle: `${input.userName || 'Student'}'s Recovery Roadmap`,
      daysRemaining: 7,
      subjectWeightage: input.weakSubjects.map(s => ({ subject: s, percentage: weight })),
      schedule: input.weakSubjects.slice(0, 7).map((sub, i) => ({
        day: `Day ${i + 1}`,
        focus: sub,
        tasks: [
          `Review fundamental concepts of ${sub}`,
          "Solve 5 standard practice problems",
          "Create concise revision notes"
        ],
        duration: "2.5 Hours"
      })),
      expertTips: [
        "Focus on your weakest subjects first while your energy is high.",
        "Take a 5-minute break every 25 minutes (Pomodoro technique).",
        "Use active recall instead of passive reading for better retention."
      ]
    };
  }
}

const generateStudyPlanFlow = ai.defineFlow(
  {
    name: 'generateStudyPlanFlow',
    inputSchema: StudyPlanInputSchema,
    outputSchema: StudyPlanOutputSchema,
  },
  async input => {
    const {output} = await ai.generate({
      prompt: `You are an expert academic counselor. Create a comprehensive, analytic study roadmap for ${input.userName || 'Student'} for their upcoming exam on ${input.examDate}.

Weak Subjects: ${input.weakSubjects.join(', ')}

INSTRUCTIONS:
1. Provide a plan for the next 7 days.
2. Calculate subject priority percentage based on complexity.
3. Include specific tasks like "Solve 5 practice problems".
4. Ensure output strictly follows the schema.`,
      output: {schema: StudyPlanOutputSchema},
    });
    return output!;
  }
);
