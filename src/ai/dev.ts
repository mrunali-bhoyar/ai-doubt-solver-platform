
import { config } from 'dotenv';
config();

import '@/ai/flows/ai-answer-summarization.ts';
import '@/ai/flows/ai-explain-like-im-5-mode.ts';
import '@/ai/flows/instant-ai-answer-generation-flow.ts';
import '@/ai/flows/check-question-quality-flow.ts';
import '@/ai/flows/generate-revision-notes-flow.ts';
import '@/ai/flows/generate-learning-suggestions-flow.ts';
import '@/ai/flows/generate-quiz-flow.ts';
import '@/ai/flows/extract-text-from-image-flow.ts';
import '@/ai/flows/content-moderation-flow.ts';
import '@/ai/flows/translate-content-flow.ts';
import '@/ai/flows/generate-study-plan-flow.ts';
import '@/ai/flows/check-plagiarism-flow.ts';
import '@/ai/flows/ai-study-buddy-flow.ts';
import '@/ai/flows/detect-difficulty-flow.ts';
import '@/ai/flows/generate-exam-answer-flow.ts';
import '@/ai/flows/predict-solve-time-flow.ts';
