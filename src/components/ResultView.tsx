import { useState } from 'react';
import {
  RotateCcw,
  Bookmark,
  Volume2,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
} from 'lucide-react';
import { CATEGORY_LABELS, LEVEL_METADATA } from '../data/questions';
import { ExamAttempt, QuestionCategory, TopikQuestion } from '../types/topik';
import { isSpeechSupported, speakKorean } from '../utils/speech';
import { ExplanationCard } from './ExplanationCard';

interface ResultViewProps {
  attempt: ExamAttempt;
  questions: TopikQuestion[];
  bookmarkIds: string[];
  onToggleBookmark: (id: string) => void;
  onRetryWrongQuestions: (wrongQuestions: TopikQuestion[]) => void;
  onBackToSetup: () => void;
}

type ReviewFilter = 'all' | 'wrong' | 'bookmarked';

const OPTION_CIRCLES = ['①', '②', '③', '④'];

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs} 秒`;
  return `${mins} 分 ${secs} 秒`;
}

export function ResultView({
  attempt,
  questions,
  bookmarkIds,
  onToggleBookmark,
  onRetryWrongQuestions,
  onBackToSetup,
}: ResultViewProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');
  // By default, expand all wrong/unanswered questions so explanations are immediately visible
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    questions.forEach((q) => {
      const selected = attempt.answers[q.id];
      initial[q.id] = selected !== q.correctIndex;
    });
    return initial;
  });

  const levelTitle =
    LEVEL_METADATA.find((l) => l.id === attempt.config.level)?.title ??
    attempt.config.level;

  const wrongQuestions = questions.filter(
    (q) => attempt.answers[q.id] !== q.correctIndex
  );

  const filteredQuestions = questions.filter((q) => {
    if (filter === 'wrong') return attempt.answers[q.id] !== q.correctIndex;
    if (filter === 'bookmarked') return bookmarkIds.includes(q.id);
    return true;
  });

  // Category accuracy breakdown
  const categories: QuestionCategory[] = ['vocab_grammar', 'reading', 'dialogue', 'listening'];
  const categoryStats = categories
    .map((cat) => {
      const items = questions.filter((q) => q.category === cat);
      if (items.length === 0) return null;
      const correct = items.filter(
        (q) => attempt.answers[q.id] === q.correctIndex
      ).length;
      return {
        category: cat,
        label: CATEGORY_LABELS[cat],
        total: items.length,
        correct,
        rate: Math.round((correct / items.length) * 100),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const toggleExpandAll = (expand: boolean) => {
    const next: Record<string, boolean> = {};
    questions.forEach((q) => {
      next[q.id] = expand;
    });
    setExpandedIds(next);
  };

  const speechAvailable = isSpeechSupported();

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToSetup}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回測驗設定</span>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {wrongQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryWrongQuestions(wrongQuestions)}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>重測本次錯題 ({wrongQuestions.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToSetup}
            className="px-4 py-2 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#1E40AF] cursor-pointer"
          >
            開啟新測驗
          </button>
        </div>
      </div>

      {/* Score Overview Card & 4-Column KPI Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">
              {levelTitle} · {CATEGORY_LABELS[attempt.config.category]} ·{' '}
              {attempt.config.mode === 'practice' ? '即時練習' : '模擬考試'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              測驗成績報告與逐題詳解
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            完成時間：
            {new Date(attempt.createdAt).toLocaleString('zh-TW', {
              month: 'numeric',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div className="pt-3">
            <p className="text-xs text-slate-500">測驗總分</p>
            <p className="mt-1 font-mono-tabular text-3xl font-bold text-[#1E3A8A]">
              {attempt.score}
              <span className="text-sm font-medium text-slate-500 ml-1">
                / 100
              </span>
            </p>
          </div>
          <div className="pt-3">
            <p className="text-xs text-slate-500">答對題數</p>
            <p className="mt-1 font-mono-tabular text-3xl font-bold text-slate-900">
              {attempt.correctCount}
              <span className="text-sm font-medium text-slate-500 ml-1">
                / {attempt.totalQuestions} 題
              </span>
            </p>
          </div>
          <div className="pt-3">
            <p className="text-xs text-slate-500">錯題／未答</p>
            <p className="mt-1 font-mono-tabular text-3xl font-bold text-rose-600">
              {wrongQuestions.length}
              <span className="text-sm font-medium text-slate-500 ml-1">題</span>
            </p>
          </div>
          <div className="pt-3">
            <p className="text-xs text-slate-500">作答耗時</p>
            <p className="mt-1 font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-900">
              {formatDuration(attempt.elapsedSeconds)}
            </p>
          </div>
        </div>

        {/* Category Breakdown */}
        {categoryStats.length > 0 && (
          <div className="pt-5 border-t border-slate-100 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              各題型表現分析
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {categoryStats.map((stat) => (
                <div
                  key={stat.category}
                  className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {stat.label}
                    </span>
                    <span className="font-mono-tabular text-slate-600">
                      {stat.correct}/{stat.total} ({stat.rate}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-[#1E3A8A] rounded-full transition-all"
                      style={{ width: `${stat.rate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Filter & Expand Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            全部題目 ({questions.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('wrong')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'wrong'
                ? 'bg-white text-rose-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            僅看錯題 ({wrongQuestions.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('bookmarked')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'bookmarked'
                ? 'bg-white text-amber-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            已收藏 ({questions.filter((q) => bookmarkIds.includes(q.id)).length})
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => toggleExpandAll(true)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
          >
            展開全部詳解
          </button>
          <button
            type="button"
            onClick={() => toggleExpandAll(false)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
          >
            收合詳解
          </button>
        </div>
      </div>

      {/* Question Review Cards */}
      <div className="space-y-5">
        {filteredQuestions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
            <p className="text-base font-semibold text-slate-900">
              此篩選條件下沒有題目
            </p>
            <p className="text-sm text-slate-500">
              {filter === 'wrong'
                ? '恭喜！本次測驗所有題目皆答對。'
                : '尚未收藏本次測驗的題目。'}
            </p>
          </div>
        ) : (
          filteredQuestions.map((q) => {
            const origIndex = questions.findIndex((item) => item.id === q.id);
            const selected = attempt.answers[q.id];
            const isCorrect = selected === q.correctIndex;
            const isExpanded = !!expandedIds[q.id];
            const isBookmarked = bookmarkIds.includes(q.id);

            return (
              <article
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      第 {origIndex + 1} 題
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{q.gradeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{CATEGORY_LABELS[q.category]}</span>
                    <span aria-hidden="true">·</span>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>答對</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                        <XCircle className="w-3.5 h-3.5" />
                        <span>
                          {typeof selected === 'number'
                            ? `答錯（選 ${OPTION_CIRCLES[selected]}，正解 ${OPTION_CIRCLES[q.correctIndex]}）`
                            : `未作答（正解 ${OPTION_CIRCLES[q.correctIndex]}）`}
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {speechAvailable && (
                      <button
                        type="button"
                        onClick={() =>
                          speakKorean(
                            [q.passage, q.prompt].filter(Boolean).join('. ')
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>朗讀</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                        isBookmarked
                          ? 'bg-amber-50 border-amber-300 text-amber-800'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${
                          isBookmarked ? 'fill-amber-500 text-amber-600' : ''
                        }`}
                      />
                      <span>{isBookmarked ? '已收藏' : '收藏'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIds((prev) => ({
                          ...prev,
                          [q.id]: !prev[q.id],
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-800 hover:bg-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isExpanded ? '收合詳解' : '查看詳解'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {q.passage && (
                  <p className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 font-korean text-sm leading-7 text-slate-800 whitespace-pre-line">
                    {q.passage.replace(/<\/?u>/g, '')}
                  </p>
                )}

                <p className="font-korean text-base font-medium leading-7 text-slate-900 whitespace-pre-line">
                  {q.prompt.replace(/<\/?u>/g, '')}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  {q.options.map((opt, idx) => {
                    const isRight = idx === q.correctIndex;
                    const isPicked = idx === selected;
                    return (
                      <div
                        key={idx}
                        className={`px-3.5 py-2.5 rounded-lg border flex items-baseline gap-2 ${
                          isRight
                            ? 'bg-emerald-50/70 border-emerald-400 text-emerald-950 font-medium'
                            : isPicked
                            ? 'bg-rose-50/70 border-rose-400 text-rose-950'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        <span className="font-semibold shrink-0">
                          {OPTION_CIRCLES[idx]}
                        </span>
                        <span className="font-korean">{opt}</span>
                      </div>
                    );
                  })}
                </div>

                {isExpanded && (
                  <ExplanationCard question={q} selectedIndex={selected} />
                )}
              </article>
            );
          })
        )}
      </div>
    </main>
  );
}
