export enum AppMode {
  HOME = 'HOME',
  LESSON_LIST = 'LESSON_LIST',
  LESSON_DETAIL = 'LESSON_DETAIL',
  SHORT_EXP = 'SHORT_EXP',
  IMP_QUESTIONS = 'IMP_QUESTIONS',
  MOCK_TEST = 'MOCK_TEST',
  VIDEO_EXP = 'VIDEO_EXP'
}

export interface LessonListResponse {
  lessons: string[];
}

export interface ShortExplanationResponse {
  explanation: string;
}

export interface ImportantQuestionsResponse {
  oneWord: string[];
  oneMark: string[];
  important: string[];
  mcqs: {
    question: string;
    options: string[];
    answer: string;
  }[];
}

export interface MockTestQuestion {
  question: string;
  options: string[];
  correctOption: string;
}

export interface MockTestResponse {
  questions: MockTestQuestion[];
}

export interface VideoExplanationResponse {
  title: string;
  script: string;
  scenes: string[];
  styleGuide: string[];
}

export interface UserSelection {
  studentClass: string;
  subject: string;
  lesson?: string;
}
