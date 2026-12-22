import { useEffect, useState } from 'react';
import {
  Clock,
  BookCheck,
  Sparkles,
  ArrowRight,
  History,
  Trash2,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  Database,
  Wand2,
  AlertCircle,
  Check,
  ChevronRight,
} from 'lucide-react';
import {
  ALL_QUESTIONS,
  CATEGORY_LABELS,
  LEVEL_METADATA,
  getFilteredQuestions,
} from '../data/questions';
import {
  ExamAttempt,
  ExamConfig,
  ExamMode,
  QuestionCategory,
  QuestionReviewFilter,
  QuestionSource,
  TopikLevel,
} from '../types/topik';

interface SetupViewProps {
  config: ExamConfig;
  onChangeConfig: (next: ExamConfig) => void;
  onStartExam: () => void;
  history: ExamAttempt[];
  onInspectAttempt: (attempt: ExamAttempt) => void;
  onClearHistory: () => void;
  apiKey: string;
  onChangeApiKey: (nextKey: string) => void;
  onClearApiKey: () => void;
  isGenerating: boolean;
  aiError: string | null;
  attemptedIds: string[];
  onClearAttemptedIds: () => void;
}

const BANK_QUESTION_COUNTS = [5, 10, 15, 20, 30];
const AI_QUESTION_COUNTS = [3, 5, 8, 10];

const REVIEW_FILTER_LABELS: Record<QuestionReviewFilter, string> = {
  all: '全部隨機',
  unseen: '只考新題目',
  attempted: '複習考過的題目',
};

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E3A8A]';

function cardClass(active: boolean, disabled = false): string {
  return `relative text-left rounded-xl border transition-all ${FOCUS_RING} ${
    disabled
      ? 'bg-slate-50 border-slate-200 text-slate-500 cursor-not-allowed'
      : active
        ? 'bg-[#EFF6FF] border-[#1E3A8A] ring-1 ring-[#1E3A8A] shadow-sm cursor-pointer'
        : 'bg-white border-slate-200 hover:border-slate-300 cursor-pointer'
  }`;
}

function CheckBadge() {
  return (
    <span
      aria-hidden="true"
      className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#1E3A8A] text-white flex items-center justify-center shadow-sm"
    >
      <Check className="w-3 h-3" strokeWidth={3} />
    </span>
  );
}

export function SetupView({
  config,
  onChangeConfig,
  onStartExam,
  history,
  onInspectAttempt,
  onClearHistory,
  apiKey,
  onChangeApiKey,
  onClearApiKey,
  isGenerating,
  aiError,
  attemptedIds,
  onClearAttemptedIds,
}: SetupViewProps) {
  const [showKey, setShowKey] = useState(false);
  const [filterNotice, setFilterNotice] = useState<string | null>(null);
  const [countNotice, setCountNotice] = useState<string | null>(null);

  const source: QuestionSource = config.source ?? 'bank';
  const isAiMode = source === 'ai';
  const reviewFilter: QuestionReviewFilter = config.reviewFilter ?? 'all';

  const totalMatchingCount = getFilteredQuestions(
    config.level,
    config.category,
    'all',
    attemptedIds
  ).length;
  const unseenCount = getFilteredQuestions(
    config.level,
    config.category,
    'unseen',
    attemptedIds
  ).length;
  const attemptedCount = getFilteredQuestions(
    config.level,
    config.category,
    'attempted',
    attemptedIds
  ).length;

  const levelAttemptedCount = getFilteredQuestions(
    config.level,
    'ALL',
    'attempted',
    attemptedIds
  ).length;
  const availablePool = getFilteredQuestions(
    config.level,
    config.category,
    reviewFilter,
    attemptedIds
  );
  const availableCount = availablePool.length;
  const effectiveCount = isAiMode
    ? config.questionCount
    : Math.min(config.questionCount, availableCount);
  const selectedLevelInfo =
    LEVEL_METADATA.find((l) => l.id === config.level) ?? LEVEL_METADATA[0];

  const adjustCountForPool = (
    currentCount: number,
    poolSize: number
  ): number => {
    if (poolSize === 0) return currentCount;
    if (poolSize >= currentCount) return currentCount;
    const largestFitting = [...BANK_QUESTION_COUNTS]
      .reverse()
      .find((c) => c <= poolSize);
    return largestFitting ?? poolSize;
  };

  useEffect(() => {
    if (isAiMode || reviewFilter === 'all' || availableCount > 0) return;
    const allPoolSize = getFilteredQuestions(
      config.level,
      config.category,
      'all',
      attemptedIds
    ).length;
    setFilterNotice(
      `「${REVIEW_FILTER_LABELS[reviewFilter]}」在此條件下沒有可用題目，已自動切回「全部隨機」。`
    );
    onChangeConfig({
      ...config,
      reviewFilter: 'all',
      questionCount: adjustCountForPool(config.questionCount, allPoolSize),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAiMode, reviewFilter, availableCount]);

  const handleSourceChange = (nextSource: QuestionSource) => {
    if (nextSource === source) return;
    if (nextSource === 'ai') {
      const nextCount = AI_QUESTION_COUNTS.includes(config.questionCount)
        ? config.questionCount
        : 5;
      setCountNotice(
        nextCount !== config.questionCount
          ? `AI 出題每次最多 10 題，已自動調整為 ${nextCount} 題。`
          : null
      );
      onChangeConfig({
        ...config,
        source: 'ai',
        questionCount: nextCount,
        // AI 出題沒有真人音檔，聽力題型改回全部題型
        category: config.category === 'listening' ? 'ALL' : config.category,
      });
    } else {
      const poolSize = getFilteredQuestions(
        config.level,
        config.category,
        reviewFilter,
        attemptedIds
      ).length;
      const baseCount = BANK_QUESTION_COUNTS.includes(config.questionCount)
        ? config.questionCount
        : 10;
      const nextCount = adjustCountForPool(baseCount, poolSize);
      setCountNotice(
        nextCount !== config.questionCount
          ? `已切回內建題庫，題數自動調整為 ${nextCount} 題。`
          : null
      );
      onChangeConfig({ ...config, source: 'bank', questionCount: nextCount });
    }
  };

  const handleLevelChange = (level: TopikLevel) => {
    if (isAiMode) {
      onChangeConfig({ ...config, level });
      return;
    }
    const poolSize = getFilteredQuestions(
      level,
      config.category,
      reviewFilter,
      attemptedIds
    ).length;
    onChangeConfig({
      ...config,
      level,
      questionCount: adjustCountForPool(config.questionCount, poolSize),
    });
  };

  const handleCategoryChange = (category: QuestionCategory | 'ALL') => {
    if (isAiMode) {
      onChangeConfig({ ...config, category });
      return;
    }
    const poolSize = getFilteredQuestions(
      config.level,
      category,
      reviewFilter,
      attemptedIds
    ).length;
    onChangeConfig({
      ...config,
      category,
      questionCount: adjustCountForPool(config.questionCount, poolSize),
    });
  };

  const handleReviewFilterChange = (nextFilter: QuestionReviewFilter) => {
    setFilterNotice(null);
    const poolSize = getFilteredQuestions(
      config.level,
      config.category,
      nextFilter,
      attemptedIds
    ).length;
    onChangeConfig({
      ...config,
      reviewFilter: nextFilter,
      questionCount: adjustCountForPool(config.questionCount, poolSize),
    });
  };

  const handleModeChange = (mode: ExamMode) => {
    onChangeConfig({ ...config, mode });
  };

  const countOptions = isAiMode ? AI_QUESTION_COUNTS : BANK_QUESTION_COUNTS;
  const canStart = isAiMode
    ? apiKey.trim().length > 0 && !isGenerating
    : effectiveCount > 0;

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-28 sm:pt-8 lg:pb-10 space-y-8">
      {/* Editorial Hero Header */}
      <section className="max-w-3xl space-y-2">
        <p className="text-sm font-medium text-[#1E3A8A]">
          韓國語能力試驗模擬系統 · 1–6 級完整題庫與詳解
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
          選擇測驗等級與題數，即時檢測 TOPIK 韓檢實力
        </h1>
        <p className="text-base text-slate-600 leading-relaxed max-w-2xl text-balance">
          每道題目皆附完整中文翻譯、核心語法、必背詞彙與四個選項的逐一辨析，支援即時練習與正式模擬考兩種模式。
        </p>
      </section>

      {/* Main 2-Column Configurator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Config Controls */}
        <div className="lg:col-span-7 space-y-8">
          {/* Step 0: Question Source */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              01. 選擇出題來源
            </h2>
            <div role="group" aria-label="出題來源" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={!isAiMode}
                onClick={() => handleSourceChange('bank')}
                disabled={isGenerating}
                className={`p-4 ${cardClass(!isAiMode)} disabled:opacity-60`}
              >
                {!isAiMode && <CheckBadge />}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Database
                      className={`w-4 h-4 ${
                        !isAiMode ? 'text-[#1E3A8A]' : 'text-slate-500'
                      }`}
                    />
                    <span className={`text-sm font-bold ${!isAiMode ? 'text-[#1E3A8A]' : 'text-slate-900'}`}>
                      內建精選題庫
                    </span>
                  </div>
                  <span className="text-[13px] font-medium text-slate-600 tabular-nums">
                    {ALL_QUESTIONS.length} 題
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] text-slate-600 leading-relaxed">
                  免 API Key、即時開考，由人工精編 1–6 級題目與完整詳解。
                </p>
              </button>

              <button
                type="button"
                aria-pressed={isAiMode}
                onClick={() => handleSourceChange('ai')}
                disabled={isGenerating}
                className={`p-4 ${cardClass(isAiMode)} disabled:opacity-60`}
              >
                {isAiMode && <CheckBadge />}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wand2
                      className={`w-4 h-4 ${
                        isAiMode ? 'text-[#1E3A8A]' : 'text-slate-500'
                      }`}
                    />
                    <span className={`text-sm font-bold ${isAiMode ? 'text-[#1E3A8A]' : 'text-slate-900'}`}>
                      AI 即時出題
                    </span>
                  </div>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    Gemini
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] text-slate-600 leading-relaxed">
                  填入自己的 Gemini API Key，依指定等級與主題即時生成新題。
                </p>
              </button>
            </div>

            {isAiMode && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="gemini-api-key"
                      className="text-[13px] font-semibold text-slate-800 inline-flex items-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#1E3A8A]" />
                      <span>Gemini API Key</span>
                    </label>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        apiKey.trim()
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {apiKey.trim() ? '已儲存在本機瀏覽器' : '請先填入 API Key'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        id="gemini-api-key"
                        type={showKey ? 'text' : 'password'}
                        value={apiKey}
                        onChange={(e) => onChangeApiKey(e.target.value)}
                        placeholder="貼上您的 Gemini API Key（例如 AIza...）"
                        autoComplete="off"
                        spellCheck={false}
                        className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 pr-10 text-sm text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-[#1E3A8A] focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((prev) => !prev)}
                        aria-label={showKey ? '隱藏 API Key' : '顯示 API Key'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 cursor-pointer"
                      >
                        {showKey ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {apiKey.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              '確定要清除已儲存的 Gemini API Key 嗎？清除後 AI 即時出題需重新填入。'
                            )
                          ) {
                            onClearApiKey();
                          }
                        }}
                        className={`min-h-10 px-3 py-2 rounded-lg border border-slate-200 text-[13px] font-medium text-slate-600 hover:text-rose-600 hover:border-rose-200 cursor-pointer shrink-0 ${FOCUS_RING}`}
                      >
                        清除
                      </button>
                    )}
                  </div>

                  <p className="text-[13px] text-slate-600 leading-relaxed">
                    您的金鑰僅儲存在目前裝置的瀏覽器{' '}
                    <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">
                      localStorage
                    </code>
                    ，直接連線至 Google Gemini API（不會傳送至其他伺服器）。可至{' '}
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1E3A8A] underline hover:text-[#1E40AF]"
                    >
                      Google AI Studio
                    </a>{' '}
                    免費申請。
                  </p>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <label
                    htmlFor="ai-topic-input"
                    className="block text-[13px] font-semibold text-slate-800"
                  >
                    指定出題主題或考點（選填）
                  </label>
                  <input
                    id="ai-topic-input"
                    type="text"
                    value={config.aiTopic ?? ''}
                    onChange={(e) =>
                      onChangeConfig({ ...config, aiTopic: e.target.value })
                    }
                    placeholder="例：機場與飯店旅遊對話、職場敬語、被動與使動、環境新聞閱讀..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-[#1E3A8A] focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Step 1: Level Selection */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                02. 選擇考試等級
              </h2>
              <span className="text-[13px] text-slate-600">
                {isAiMode
                  ? 'AI 將依選定等級命題'
                  : `題庫共收錄 ${ALL_QUESTIONS.length} 道精選試題`}
              </span>
            </div>
            <div role="group" aria-label="考試等級" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LEVEL_METADATA.map((lvl) => {
                const active = config.level === lvl.id;
                const count = getFilteredQuestions(lvl.id, 'ALL').length;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleLevelChange(lvl.id)}
                    className={`p-4 ${cardClass(active)}`}
                  >
                    {active && <CheckBadge />}
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-bold ${
                          active ? 'text-[#1E3A8A]' : 'text-slate-900'
                        }`}
                      >
                        {lvl.title}
                      </span>
                      <span className="text-[13px] font-medium text-slate-600 tabular-nums">
                        {isAiMode
                          ? lvl.gradeRange
                          : `${lvl.gradeRange} · ${count} 題`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-700">
                      {lvl.subtitle}
                    </p>
                    <p className="mt-1.5 text-[13px] text-slate-600 leading-relaxed">
                      {lvl.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Category Filter */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              03. 測驗題型範圍
            </h2>
            <div role="group" aria-label="測驗題型範圍" className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {(Object.keys(CATEGORY_LABELS) as (QuestionCategory | 'ALL')[]).map(
                (cat) => {
                  const active = config.category === cat;
                  const count = getFilteredQuestions(config.level, cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleCategoryChange(cat)}
                      disabled={isAiMode ? cat === 'listening' : count === 0}
                      className={`px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap ${FOCUS_RING} ${
                        active
                          ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                          : (isAiMode ? cat === 'listening' : count === 0)
                            ? 'bg-slate-50 text-slate-500 border-slate-200'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {isAiMode
                        ? CATEGORY_LABELS[cat]
                        : `${CATEGORY_LABELS[cat]} (${count})`}
                    </button>
                  );
                }
              )}
            </div>
          </section>

          {/* Step 2.5: Unseen vs Attempted Filter (Bank Mode only) */}
          {!isAiMode && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  04. 題目新舊篩選
                </h2>
                {attemptedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `確定要重置已考紀錄嗎？將清除全部級數已累積的 ${attemptedIds.length} 題作答紀錄，「只考新題目／複習考過的題目」將重新計算。此操作無法復原。`
                        )
                      ) {
                        onClearAttemptedIds();
                      }
                    }}
                    className={`min-h-10 px-3 py-2 rounded-lg border border-slate-200 bg-white text-[13px] font-medium text-slate-600 hover:text-rose-600 hover:border-rose-200 cursor-pointer ${FOCUS_RING}`}
                  >
                    重置已考紀錄（全部級數已累積 {attemptedIds.length} 題，目前級數{' '}
                    {levelAttemptedCount} 題）
                  </button>
                )}
              </div>

              <div role="group" aria-label="題目新舊篩選" className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      id: 'all',
                      title: '全部隨機',
                      count: totalMatchingCount,
                      desc: '包含新題與已考過題目',
                    },
                    {
                      id: 'unseen',
                      title: '只考新題目',
                      count: unseenCount,
                      desc:
                        attemptedCount === 0
                          ? '排除曾作答過的題目（目前與全部隨機相同）'
                          : '排除曾作答過的題目',
                    },
                    {
                      id: 'attempted',
                      title: '複習考過的題目',
                      count: attemptedCount,
                      desc: '重溫過去曾作答的題目',
                    },
                  ] as const
                ).map((item) => {
                  const active = reviewFilter === item.id;
                  const disabled = item.count === 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      disabled={disabled}
                      onClick={() => handleReviewFilterChange(item.id)}
                      className={`px-3.5 py-3 ${cardClass(active, disabled)}`}
                    >
                      {active && !disabled && <CheckBadge />}
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-sm font-bold ${
                            disabled
                              ? 'text-slate-500'
                              : active
                                ? 'text-[#1E3A8A]'
                                : 'text-slate-900'
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="text-[13px] font-medium text-slate-600 tabular-nums">
                          {item.count} 題
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] text-slate-600">
                        {disabled
                          ? item.id === 'attempted'
                            ? '尚無紀錄，先完成一次測驗再來複習'
                            : '此條件下已無可用題目'
                          : item.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {filterNotice && (
                <p
                  aria-live="polite"
                  className="text-[13px] text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-2"
                >
                  {filterNotice}
                </p>
              )}
              {reviewFilter === 'unseen' && unseenCount === 0 && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-2">
                  此條件下的題目您已全部考過一次！可切換至「複習考過的題目」、「全部隨機」，或點右上角「重置已考紀錄」。
                </p>
              )}
              {reviewFilter === 'attempted' && attemptedCount === 0 && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-2">
                  此條件下尚未有任何考過的題目紀錄，請先選擇「只考新題目」或「全部隨機」完成測驗後再來複習。
                </p>
              )}
            </section>
          )}

          {/* Step 3: Question Count */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {isAiMode ? '04' : '05'}. 選擇測驗題數
              </h2>
              <span className="text-[13px] text-slate-600 tabular-nums">
                {isAiMode
                  ? '建議單次 3–5 題（生成速度最快）'
                  : `目前篩選可用題數：${availableCount} 題`}
              </span>
            </div>
            {!isAiMode && availableCount > 0 && availableCount < 5 ? (
              <div role="group" aria-label="選擇測驗題數">
                <button
                  type="button"
                  aria-pressed={true}
                  onClick={() =>
                    onChangeConfig({ ...config, questionCount: availableCount })
                  }
                  className={`w-full py-3 px-2 rounded-lg border text-center bg-[#1E3A8A] text-white border-[#1E3A8A] font-semibold cursor-pointer ${FOCUS_RING}`}
                >
                  <span className="text-base">全部 {availableCount} 題</span>
                  <span className="text-[13px] ml-2 font-normal">
                    目前條件下僅有 {availableCount} 題可用
                  </span>
                </button>
              </div>
            ) : (
              <div
                role="group"
                aria-label="選擇測驗題數"
                className={`grid gap-2.5 ${
                  isAiMode ? 'grid-cols-4' : 'grid-cols-5'
                }`}
              >
                {countOptions.map((cnt) => {
                  const isEnough = isAiMode ? true : availableCount >= cnt;
                  const active =
                    isAiMode
                      ? config.questionCount === cnt
                      : effectiveCount === cnt && availableCount > 0;
                  return (
                    <button
                      key={cnt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setCountNotice(null);
                        onChangeConfig({ ...config, questionCount: cnt });
                      }}
                      disabled={!isEnough}
                      className={`py-3 px-2 rounded-lg border text-center transition-colors ${FOCUS_RING} ${
                        active
                          ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] font-semibold cursor-pointer'
                          : isEnough
                            ? 'bg-white text-slate-800 border-slate-200 hover:border-slate-300 font-medium cursor-pointer'
                            : 'bg-slate-50 text-slate-500 border-slate-200 font-medium cursor-not-allowed'
                      }`}
                    >
                      <span className="text-base tabular-nums">{cnt}</span>
                      <span className="text-[13px] ml-1">題</span>
                    </button>
                  );
                })}
              </div>
            )}
            {countNotice && (
              <p aria-live="polite" className="text-[13px] text-slate-600">
                {countNotice}
              </p>
            )}
          </section>

          {/* Step 4: Exam Mode */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              {isAiMode ? '05' : '06'}. 作答與詳解模式
            </h2>
            <div role="group" aria-label="作答與詳解模式" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={config.mode === 'practice'}
                onClick={() => handleModeChange('practice')}
                className={`p-4 ${cardClass(config.mode === 'practice')}`}
              >
                {config.mode === 'practice' && <CheckBadge />}
                <div className="flex items-center gap-2">
                  <Sparkles
                    className={`w-4 h-4 ${
                      config.mode === 'practice'
                        ? 'text-[#1E3A8A]'
                        : 'text-slate-500'
                    }`}
                  />
                  <span className={`text-sm font-bold ${config.mode === 'practice' ? 'text-[#1E3A8A]' : 'text-slate-900'}`}>
                    即時練習模式
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] text-slate-600 leading-relaxed">
                  每選完一題立即核對正誤並展開中文翻譯與文法詳解，適合平時邊做邊學。
                </p>
              </button>

              <button
                type="button"
                aria-pressed={config.mode === 'simulation'}
                onClick={() => handleModeChange('simulation')}
                className={`p-4 ${cardClass(config.mode === 'simulation')}`}
              >
                {config.mode === 'simulation' && <CheckBadge />}
                <div className="flex items-center gap-2">
                  <Clock
                    className={`w-4 h-4 ${
                      config.mode === 'simulation'
                        ? 'text-[#1E3A8A]'
                        : 'text-slate-500'
                    }`}
                  />
                  <span className={`text-sm font-bold ${config.mode === 'simulation' ? 'text-[#1E3A8A]' : 'text-slate-900'}`}>
                    模擬考試模式
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] text-slate-600 leading-relaxed">
                  模擬真實考場節奏，作答期間不顯示答案，交卷後統一計算成績並逐題檢視詳解。
                </p>
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Exam Spec Sheet & History */}
        <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="space-y-1">
              <p className="text-[13px] font-medium text-slate-600">
                本次測驗試卷規格
              </p>
              <h3 className="text-xl font-bold text-slate-900">
                {selectedLevelInfo.title}（{selectedLevelInfo.gradeRange}）
              </h3>
              <p className="text-[13px] text-slate-600">
                {selectedLevelInfo.targetAudience}
              </p>
            </div>

            <dl className="divide-y divide-slate-100 border-t border-b border-slate-100 text-sm">
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-600">出題來源</dt>
                <dd className="font-semibold text-slate-900">
                  {isAiMode ? 'Gemini AI 即時命題' : '內建精選題庫'}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-600">測驗題型</dt>
                <dd className="font-semibold text-slate-900">
                  {CATEGORY_LABELS[config.category]}
                </dd>
              </div>
              {!isAiMode && (
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-slate-600">新舊題篩選</dt>
                  <dd className="font-semibold text-slate-900">
                    {REVIEW_FILTER_LABELS[reviewFilter]}
                  </dd>
                </div>
              )}
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-600">出題數量</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {effectiveCount} 題（{isAiMode ? '即時生成' : '隨機抽題'}）
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-600">作答模式</dt>
                <dd className="font-semibold text-slate-900">
                  {config.mode === 'practice'
                    ? '即時練習（附單題詳解）'
                    : '模擬考場（交卷後詳解）'}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-600">預估作答時間</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {effectiveCount > 0
                    ? `約 ${Math.max(3, Math.round(effectiveCount * 1.2))} 分鐘`
                    : '—'}
                </dd>
              </div>
            </dl>

            {isAiMode && aiError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 flex items-start gap-2.5 text-xs text-rose-700 leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={onStartExam}
              disabled={!canStart}
              className={`w-full py-3.5 px-5 rounded-lg bg-[#1E3A8A] text-white font-semibold text-sm hover:bg-[#1E40AF] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>AI 正在命題與編寫詳解中...</span>
                </>
              ) : (
                <>
                  <span>
                    {isAiMode
                      ? `AI 生成並開始測驗（${effectiveCount} 題）`
                      : `開始本次測驗（${effectiveCount} 題）`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {isAiMode && !apiKey.trim() && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-2">
                請先在左側「Gemini API Key」欄位填入您的金鑰，即可啟動 AI 即時出題。
              </p>
            )}

            <div className="flex items-start gap-2.5 text-[13px] text-slate-600 leading-relaxed">
              <BookCheck className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>
                系統將自動把答錯題目收錄至「錯題複習」（含 AI 生成試題），並支援考場內一鍵朗讀韓文題幹。
              </span>
            </div>
          </div>

          {/* Recent Attempts */}
          {history.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-slate-500" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    最近測驗紀錄
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        '確定要清除全部測驗紀錄嗎？最近測驗紀錄將全部刪除，此操作無法復原。'
                      )
                    ) {
                      onClearHistory();
                    }
                  }}
                  className={`min-h-10 px-3 py-2 rounded-lg border border-slate-200 bg-white text-[13px] font-medium text-slate-600 hover:text-rose-600 hover:border-rose-200 inline-flex items-center gap-1 cursor-pointer ${FOCUS_RING}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>清除</span>
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {history.slice(0, 4).map((attempt) => {
                  const lvlTitle =
                    LEVEL_METADATA.find((l) => l.id === attempt.config.level)
                      ?.title ?? attempt.config.level;
                  const dateLabel = new Date(
                    attempt.createdAt
                  ).toLocaleDateString('zh-TW', {
                    month: 'numeric',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <button
                      key={attempt.id}
                      type="button"
                      onClick={() => onInspectAttempt(attempt)}
                      aria-label={`查看 ${lvlTitle} ${attempt.totalQuestions} 題測驗紀錄，得分 ${attempt.score} 分`}
                      className={`w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors cursor-pointer ${FOCUS_RING}`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {lvlTitle} · {attempt.totalQuestions} 題
                        </p>
                        <p className="text-[13px] text-slate-600">{dateLabel}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <p className="text-sm font-bold text-[#1E3A8A] tabular-nums">
                            {attempt.score} 分
                          </p>
                          <p className="text-[13px] text-slate-600 tabular-nums">
                            {attempt.correctCount}/{attempt.totalQuestions} 對
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-0.5 text-[13px] font-medium text-[#1E3A8A]">
                          查看
                          <ChevronRight className="w-4 h-4" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile sticky CTA */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur border-t border-slate-200 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">
              {selectedLevelInfo.title}
            </p>
            <p className="text-[13px] text-slate-600 tabular-nums">
              {effectiveCount} 題 ·{' '}
              {config.mode === 'practice' ? '即時練習' : '模擬考試'}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartExam}
            disabled={!canStart}
            className={`shrink-0 min-h-11 px-5 py-2.5 rounded-lg bg-[#1E3A8A] text-white font-semibold text-sm hover:bg-[#1E40AF] transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>AI 出題中...</span>
              </>
            ) : (
              <>
                <span>開始測驗</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </main>
  );
}
