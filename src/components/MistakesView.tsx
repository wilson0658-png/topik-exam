import { useState } from 'react';
import {
  Bookmark,
  Check,
  RotateCcw,
  Volume2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../data/questions';
import { TopikLevel, TopikQuestion } from '../types/topik';
import { isSpeechSupported, speakKorean } from '../utils/speech';
import { ExplanationCard } from './ExplanationCard';

interface MistakesViewProps {
  mistakeIds: string[];
  bookmarkIds: string[];
  questionMap: Record<string, TopikQuestion>;
  onRemoveMistake: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onPracticeQuestions: (questions: TopikQuestion[]) => void;
  onBackToSetup: () => void;
}

type NotebookTab = 'mistakes' | 'bookmarks';

export function MistakesView({
  mistakeIds,
  bookmarkIds,
  questionMap,
  onRemoveMistake,
  onToggleBookmark,
  onPracticeQuestions,
  onBackToSetup,
}: MistakesViewProps) {
  const [tab, setTab] = useState<NotebookTab>('mistakes');
  const [levelFilter, setLevelFilter] = useState<TopikLevel>('MIXED');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const sourceIds = tab === 'mistakes' ? mistakeIds : bookmarkIds;
  const allItems = sourceIds
    .map((id) => questionMap[id])
    .filter((q): q is TopikQuestion => Boolean(q));

  const filteredItems = allItems.filter((q) =>
    levelFilter === 'MIXED' ? true : q.level === levelFilter
  );

  const speechAvailable = isSpeechSupported();

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#1E3A8A]">個人複習筆記本</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            錯題複習與重點收藏
          </h1>
          <p className="text-sm text-slate-600">
            測驗中答錯的題目會自動收錄於此，複習詳解後可隨時發起專項重測。
          </p>
        </div>

        {filteredItems.length > 0 && (
          <button
            type="button"
            onClick={() => onPracticeQuestions(filteredItems)}
            className="px-4 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#1E40AF] inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>
              針對目前清單重測（{filteredItems.length} 題）
            </span>
          </button>
        )}
      </div>

      {/* Tabs + Level Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('mistakes')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'mistakes'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            錯題筆記 ({mistakeIds.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('bookmarks')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'bookmarks'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            我的收藏 ({bookmarkIds.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'MIXED', label: '全級數' },
              { id: 'TOPIK_1', label: 'TOPIK I (1-2級)' },
              { id: 'TOPIK_2_MID', label: 'TOPIK II 中級 (3-4級)' },
              { id: 'TOPIK_2_HIGH', label: 'TOPIK II 高級 (5-6級)' },
            ] as { id: TopikLevel; label: string }[]
          ).map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              onClick={() => setLevelFilter(lvl.id)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                levelFilter === lvl.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {lvl.label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900">
              {tab === 'mistakes'
                ? '目前沒有錯題紀錄'
                : '目前沒有收藏的題目'}
            </h2>
            <p className="text-sm text-slate-500">
              {tab === 'mistakes'
                ? '完成測驗後，答錯的題目會自動整理到這裡方便考前複習。'
                : '在作答或檢視詳解時點擊「收藏」，即可將重要考題加入清單。'}
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToSetup}
            className="px-4 py-2 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#1E40AF] cursor-pointer"
          >
            前往開始測驗
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((q, index) => {
            const isExpanded = expandedIds[q.id] ?? true;
            const isBookmarked = bookmarkIds.includes(q.id);
            return (
              <article
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      #{index + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{q.gradeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{CATEGORY_LABELS[q.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.questionTypeLabel}</span>
                    {q.id.startsWith('ai-') && (
                      <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium border border-indigo-200/70">
                        AI 出題
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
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

                    {tab === 'mistakes' && (
                      <button
                        type="button"
                        onClick={() => onRemoveMistake(q.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 text-xs font-medium text-emerald-800 hover:bg-emerald-100 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>標記已掌握</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIds((prev) => ({
                          ...prev,
                          [q.id]: !isExpanded,
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-800 hover:bg-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isExpanded ? '收合詳解' : '展開詳解'}</span>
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

                {isExpanded && (
                  <ExplanationCard question={q} selectedIndex={q.correctIndex} />
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
