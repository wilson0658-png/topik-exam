import { TOPIK1_QUESTIONS } from './questions_topik1';
import { TOPIK1_QUESTIONS_P2 } from './questions_topik1_p2';
import { TOPIK1_QUESTIONS_P3 } from './questions_topik1_p3';
import { TOPIK2_MID_QUESTIONS } from './questions_topik2_mid';
import { TOPIK2_MID_QUESTIONS_P2 } from './questions_topik2_mid_p2';
import { TOPIK2_MID_QUESTIONS_P3 } from './questions_topik2_mid_p3';
import { TOPIK2_MID_QUESTIONS_P4 } from './questions_topik2_mid_p4';
import { TOPIK2_MID_QUESTIONS_P5 } from './questions_topik2_mid_p5';
import { TOPIK2_MID_QUESTIONS_P6 } from './questions_topik2_mid_p6';
import { TOPIK2_MID_QUESTIONS_P7 } from './questions_topik2_mid_p7';
import { TOPIK2_HIGH_QUESTIONS } from './questions_topik2_high';
import { TOPIK2_HIGH_QUESTIONS_P2 } from './questions_topik2_high_p2';
import { TOPIK2_HIGH_QUESTIONS_P3 } from './questions_topik2_high_p3';
import { TOPIK2_HIGH_QUESTIONS_P4 } from './questions_topik2_high_p4';
import { TOPIK2_HIGH_QUESTIONS_P5 } from './questions_topik2_high_p5';
import { LISTENING_TOPIK1_QUESTIONS } from './questions_listening_topik1';
import { LISTENING_TOPIK2_QUESTIONS } from './questions_listening_topik2';
import { LISTENING_TOPIK2_HIGH_QUESTIONS } from './questions_listening_topik2_high';
import {
  QuestionCategory,
  QuestionReviewFilter,
  TopikLevel,
  TopikQuestion,
} from '../types/topik';

export const ALL_QUESTIONS: TopikQuestion[] = [
  ...TOPIK1_QUESTIONS,
  ...TOPIK1_QUESTIONS_P2,
  ...TOPIK1_QUESTIONS_P3,
  ...TOPIK2_MID_QUESTIONS,
  ...TOPIK2_MID_QUESTIONS_P2,
  ...TOPIK2_MID_QUESTIONS_P3,
  ...TOPIK2_MID_QUESTIONS_P4,
  ...TOPIK2_MID_QUESTIONS_P5,
  ...TOPIK2_MID_QUESTIONS_P6,
  ...TOPIK2_MID_QUESTIONS_P7,
  ...TOPIK2_HIGH_QUESTIONS,
  ...TOPIK2_HIGH_QUESTIONS_P2,
  ...TOPIK2_HIGH_QUESTIONS_P3,
  ...TOPIK2_HIGH_QUESTIONS_P4,
  ...TOPIK2_HIGH_QUESTIONS_P5,
  ...LISTENING_TOPIK1_QUESTIONS,
  ...LISTENING_TOPIK2_QUESTIONS,
  ...LISTENING_TOPIK2_HIGH_QUESTIONS,
];

export const QUESTION_MAP: Record<string, TopikQuestion> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

export interface LevelInfo {
  id: TopikLevel;
  title: string;
  subtitle: string;
  gradeRange: string;
  description: string;
  targetAudience: string;
}

export const LEVEL_METADATA: LevelInfo[] = [
  {
    id: 'TOPIK_1',
    title: 'TOPIK I 初級',
    subtitle: '基礎會話與生活語法',
    gradeRange: '1–2 級',
    description: '涵蓋基礎助詞、日常購物問路、不規則變化與短篇生活公告閱讀。',
    targetAudience: '韓語學習約 150–300 小時',
  },
  {
    id: 'TOPIK_2_MID',
    title: 'TOPIK II 中級',
    subtitle: '職場溝通與社會現象',
    gradeRange: '3–4 級',
    description: '涵蓋複合連接詞尾、被使動語態、俗諺慣用語與新聞段落邏輯推理。',
    targetAudience: '留學申請、一般職場溝通基準',
  },
  {
    id: 'TOPIK_2_HIGH',
    title: 'TOPIK II 高級',
    subtitle: '社論評論與高階漢字詞',
    gradeRange: '5–6 級',
    description: '涵蓋高階書面語法、四字漢字成語、新聞標題解析與長篇論說文判讀。',
    targetAudience: '韓企專業工作、研究所學術門檻',
  },
  {
    id: 'MIXED',
    title: '全級數綜合模擬',
    subtitle: '跨級數混合實戰',
    gradeRange: '1–6 級',
    description: '從初級、中級到高級題庫均衡抽題，全面檢測韓語實力落點。',
    targetAudience: '適合實力檢測與自我摸底',
  },
];

export const CATEGORY_LABELS: Record<QuestionCategory | 'ALL', string> = {
  ALL: '全部題型',
  vocab_grammar: '詞彙與語法',
  reading: '閱讀理解',
  dialogue: '對話情境',
  listening: '聽力（真人音檔）',
};

export function getFilteredQuestions(
  level: TopikLevel,
  category: QuestionCategory | 'ALL',
  reviewFilter: QuestionReviewFilter = 'all',
  attemptedIds: string[] = []
): TopikQuestion[] {
  const attemptedSet =
    reviewFilter === 'all' ? null : new Set(attemptedIds);

  return ALL_QUESTIONS.filter((q) => {
    const levelMatch = level === 'MIXED' ? true : q.level === level;
    const catMatch = category === 'ALL' ? true : q.category === category;
    if (!levelMatch || !catMatch) return false;
    if (!attemptedSet) return true;
    const isAttempted = attemptedSet.has(q.id);
    return reviewFilter === 'attempted' ? isAttempted : !isAttempted;
  });
}

export function buildQuizQuestions(
  level: TopikLevel,
  category: QuestionCategory | 'ALL',
  count: number,
  reviewFilter: QuestionReviewFilter = 'all',
  attemptedIds: string[] = []
): TopikQuestion[] {
  const pool = [
    ...getFilteredQuestions(level, category, reviewFilter, attemptedIds),
  ];
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}
