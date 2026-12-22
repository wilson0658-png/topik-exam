export type TopikLevel = 'TOPIK_1' | 'TOPIK_2_MID' | 'TOPIK_2_HIGH' | 'MIXED';

export type QuestionCategory = 'vocab_grammar' | 'reading' | 'dialogue' | 'listening';

export type ExamMode = 'practice' | 'simulation';

export type QuestionSource = 'bank' | 'ai';

export type QuestionReviewFilter = 'all' | 'unseen' | 'attempted';

export interface VocabOrGrammarItem {
  term: string;
  meaning: string;
  note?: string;
}

export interface OptionAnalysis {
  optionIndex: number; // 0 to 3
  analysis: string;
}

export interface ListeningAudio {
  src: string[]; // 依序播放的音檔，路徑相對於 public/（例：audio/listening/l1-01.wav）
  transcript: string; // 音檔原文，作答後才顯示
  kssRow: number[]; // 每段音檔在 KSS Dataset 的列號（其他音源為空陣列）
  sourceIds?: string[]; // 其他音源的句子編號（例：Zeroth 的 utterance id）
  credit: string; // 音源出處與授權
  sourceUrl: string; // 音源頁面
}

export interface TopikQuestion {
  id: string;
  level: Exclude<TopikLevel, 'MIXED'>;
  gradeLabel: string; // e.g., '1級', '2級', '3級', '4級', '5級', '6級'
  category: QuestionCategory;
  questionTypeLabel: string; // e.g., '填入適當語詞', '語法置換', '閱讀主旨', '對話回應'
  instruction: string; // e.g., '다음 (   )에 들어갈 가장 알맞은 것을 고르십시오.'
  passage?: string; // Optional reading passage or dialogue context
  prompt: string; // Question stem in Korean
  options: [string, string, string, string];
  correctIndex: number; // 0-3
  audio?: ListeningAudio; // 聽力題才有
  explanation: {
    translation: string; // Chinese translation of passage & prompt
    optionTranslations: [string, string, string, string];
    summary: string; // Detailed core explanation
    keyPoints: VocabOrGrammarItem[]; // Key grammar & vocabulary
    distractorNotes: string[]; // Why other options are wrong (aligned 0..3)
  };
}

export interface ExamConfig {
  level: TopikLevel;
  category: QuestionCategory | 'ALL';
  questionCount: number;
  mode: ExamMode;
  source?: QuestionSource;
  aiTopic?: string;
  reviewFilter?: QuestionReviewFilter;
}

export interface ExamAttempt {
  id: string;
  createdAt: string;
  config: ExamConfig;
  questionIds: string[];
  answers: Record<string, number>; // questionId -> selectedIndex
  elapsedSeconds: number;
  score: number;
  totalQuestions: number;
  correctCount: number;
}

export type AppView = 'setup' | 'exam' | 'result' | 'mistakes' | 'guide';
