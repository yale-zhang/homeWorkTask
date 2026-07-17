
export enum Subject {
  MATH = 'Mathematics',
  SCIENCE = 'Science',
  ENGLISH = 'English',
  HISTORY = 'History',
  CHINESE = 'Chinese'
}

export enum AssignmentCategory {
  MAJOR_GRADE = 'Major Grade',
  QUIZ = 'Quiz',
  HOMEWORK = 'Homework',
  PRACTICE = 'Daily Practice'
}


export enum EventType {
  HOMEWORK = 'Daily Homework',
  WEEKLY_QUIZ = 'Weekly Quiz',
  MONTHLY_TEST = 'Monthly Test',
  MIDTERM = 'Midterm Exam',
  FINAL = 'Final Exam'
}

export interface SchoolNode {
  id: string;
  name: string;
  order: number;
}

export interface EventNode {
  id: string;
  name: string;
  type: EventType;
  order: number;
  schoolId: string; // Link to a specific school
}

export interface AcademicEvent {
  id: string;
  type: EventType;
  title: string;
  date: string;
  level: 'School' | 'Class';
  description?: string;
}

export interface AppSettings {
  schools: SchoolNode[]; // Managed schools
  eventNodes: EventNode[]; // Managed event categories per school
}

export interface UserProfile {
  id: string;
  nickname: string;
  avatar: string;
  grade: string;
  school?: string; // This will now correspond to a SchoolNode.name or id
  password?: string;
}

export interface HomeworkTask {
  id: string;
  title: string;
  source: string;
  subject: Subject;
  category: string;
  content: string;
  deadline: string;
  status: 'pending' | 'submitted' | 'processing' | 'graded';
  timestamp: number;
  submissionImage?: string;
  result?: GradingResult;
  isGeneratingPlan?: boolean;
}

export interface GradingResult {
  score: number;
  totalScore: number;
  strengths: string[];
  weaknesses: string[];
  detailedFeedback: string;
  extractedText?: string;
  knowledgePoints: {
    point: string;
    mastery: number;
  }[];
}

export interface LearningTask {
  id: string;
  title: string;
  type: 'video' | 'exercise' | 'reading';
  url?: string;
  description: string;
  completed?: boolean;
  metadata?: {
    duration?: string;
    questionsCount?: number;
    difficulty?: string;
    readingTime?: string;
    topic?: string;
  };
}

export interface LearningPlan {
  id: string;
  focusArea: string;
  deepAnalysis?: string;
  tasks: LearningTask[];
  createdAt: number;
  sourceTaskId?: string;
  sourceTaskTitle?: string;
  sourceTaskSubject?: string;
}

export interface Question {
  id: string;
  type: 'choice' | 'multi_choice' | 'fill_blank' | 'short_answer' | 'ordering' | 'true_false';
  question: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
  knowledgePoint?: string;
}

export interface Exercise {
  id: string;
  learningPlanId: string;
  taskId: string;
  title: string;
  subject: string;
  description?: string;
  questions: Question[];
  lang?: string;
  createdAt: number;
}

export interface AIFeedbackItem {
  score: number;
  totalScore: number;
  feedback: string;
  reasoning: string;
  needsReview?: boolean;
}

export interface ExerciseAttempt {
  id: string;
  exerciseId: string;
  answers: Record<string, string>;
  score: number;
  totalScore: number;
  durationSec: number;
  aiFeedback?: Record<string, AIFeedbackItem>;
  createdAt: number;
}

export interface UserProficiency {
  id: string;
  userId: string;
  knowledgePoint: string;
  proficiencyScore: number;
  attemptCount: number;
  lastUpdated: number;
}

export interface WeeklyStats {
  date: string;
  completionRate: number;
  averageScore: number;
}

export interface MistakeBookItem {
  id: string;
  userId: string;
  exerciseId?: string;
  questionId?: string;
  questionSnapshot?: string;
  userAnswer?: string;
  correctAnswer?: string;
  explanation?: string;
  knowledgePoint?: string;
  mistakeCount: number;
  lastAttemptAt: number;
  mastered: boolean;
}

export interface ExerciseReport {
  dailyStats: { date: string; score: number; completion: number }[];
  totalExercises: number;
  totalTimeSpentMin: number;
  averageScore: number;
  mistakeRate: number;
}
