import { useState } from 'react';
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

  const handleSourceChange = (nextSource: QuestionSource) => {
    if (nextSource === source) return;
    if (nextSource === 'ai') {
      onChangeConfig({
        ...config,
        source: 'ai',
        questionCount: AI_QUESTION_COUNTS.includes(config.questionCount)
          ? config.questionCount
          : 5,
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
      onChangeConfig({
        ...config,
        source: 'bank',
        questionCount: adjustCountForPool(baseCount, poolSize),
      });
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
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Editorial Hero Header */}
      <section className="max-w-3xl space-y-3">
        <p className="text-sm font-medium text-[#1E3A8A]">
          韓國語能力試驗模擬系統 · 1–6 級完整題庫與詳解
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
          選擇測驗等級與題數，即時檢測 TOPIK 韓檢實力
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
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
              00. 選擇出題來源
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSourceChange('bank')}
                disabled={isGenerating}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                  !isAiMode
                    ? 'bg-white border-[#1E3A8A] ring-1 ring-[#1E3A8A] shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Database
                      className={`w-4 h-4 ${
                        !isAiMode ? 'text-[#1E3A8A]' : 'text-slate-500'
                      }`}
                    />
                    <span className="text-sm font-bold text-slate-900">
                      內建精選題庫
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {ALL_QUESTIONS.length} 題
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  免 API Key、即時開考，由人工精編 1–6 級題目與完整詳解。
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSourceChange('ai')}
                disabled={isGenerating}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                  isAiMode
                    ? 'bg-white border-[#1E3A8A] ring-1 ring-[#1E3A8A] shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wand2
                      className={`w-4 h-4 ${
                        isAiMode ? 'text-[#1E3A8A]' : 'text-slate-500'
                      }`}
                    />
                    <span className="text-sm font-bold text-slate-900">
                      AI 即時出題
                    </span>
                  </div>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    Gemini
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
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
                      className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#1E3A8A]" />
                      <span>Gemini API Key</span>
                    </label>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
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
                        className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#1E3A8A] focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((prev) => !prev)}
                        aria-label={showKey ? '隱藏 API Key' : '顯示 API Key'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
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
                        onClick={onClearApiKey}
                        className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:text-rose-600 hover:border-rose-200 cursor-pointer shrink-0"
                      >
                        清除
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed">
                    您的金鑰僅儲存在目前裝置的瀏覽器{' '}
                    <code className="text-[11px] bg-slate-100 px-1 py-0.5 rounded">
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
                    className="block text-xs font-semibold text-slate-800"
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
                    className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#1E3A8A] focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Step 1: Level Selection */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                01. 選擇考試等級
              </h2>
              <span className="text-xs text-slate-500">
                {isAiMode
                  ? 'AI 將依選定等級命題'
                  : `題庫共收錄 ${ALL_QUESTIONS.length} 道精選試題`}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LEVEL_METADATA.map((lvl) => {
                const active = config.level === lvl.id;
                const count = getFilteredQuestions(lvl.id, 'ALL').length;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => handleLevelChange(lvl.id)}
                    className={`text-left p-4 rounded-xl border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                      active
                        ? 'bg-white border-[#1E3A8A] ring-1 ring-[#1E3A8A] shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-bold ${
                          active ? 'text-[#1E3A8A]' : 'text-slate-900'
                        }`}
                      >
                        {lvl.title}
                      </span>
                      <span className="text-xs font-medium text-slate-500 tabular-nums">
                        {isAiMode
                          ? lvl.gradeRange
                          : `${lvl.gradeRange} · ${count} 題`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-700">
                      {lvl.subtitle}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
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
              02. 測驗題型範圍
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(Object.keys(CATEGORY_LABELS) as (QuestionCategory | 'ALL')[]).map(
                (cat) => {
                  const active = config.category === cat;
                  const count = getFilteredQuestions(config.level, cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategoryChange(cat)}
                      disabled={!isAiMode && count === 0}
                      className={`px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                        active
                          ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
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
                  題目新舊篩選
                </h2>
                {attemptedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearAttemptedIds}
                    className="text-xs text-slate-500 hover:text-rose-600 underline underline-offset-2 cursor-pointer"
                  >
                    重置已考紀錄（已累積 {attemptedIds.length} 題）
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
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
                      desc: '排除曾作答過的題目',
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
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleReviewFilterChange(item.id)}
                      className={`text-left px-3.5 py-3 rounded-xl border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                        active
                          ? 'bg-white border-[#1E3A8A] ring-1 ring-[#1E3A8A] shadow-sm'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-sm font-bold ${
                            active ? 'text-[#1E3A8A]' : 'text-slate-900'
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="text-xs font-medium text-slate-500 tabular-nums">
                          {item.count} 題
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
                    </button>
                  );
                })}
              </div>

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
                03. 選擇測驗題數
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {isAiMode
                  ? '建議單次 3–5 題（生成速度最快）'
                  : `目前篩選可用題數：${availableCount} 題`}
              </span>
            </div>
            <div
              className={`grid gap-2.5 ${
                isAiMode ? 'grid-cols-4' : 'grid-cols-5'
              }`}
            >
              {countOptions.map((cnt) => {
                const isEnough = isAiMode ? true : availableCount >= cnt;
                const active = effectiveCount === cnt && availableCount > 0;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, questionCount: cnt })
                    }
                    disabled={!isEnough}
                    className={`py-3 px-2 rounded-lg border text-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                      active
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] font-semibold'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300 font-medium'
                    }`}
                  >
                    <span className="text-base tabular-nums">{cnt}</span>
                    <span className="text-xs ml-1">題</span>
                  </button>
                );
              })}
            </div>
            {!isAiMode && availableCount > 0 && availableCount < 5 && (
              <p className="text-xs text-slate-500">
                提示：目前條件下僅有 {availableCount} 題可用，系統將直接抽取全部{' '}
                {availableCount} 題進行測驗。
              </p>
            )}
          </section>

          {/* Step 4: Exam Mode */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              04. 作答與詳解模式
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleModeChange('practice')}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                  config.mode === 'practice'
                    ? 'bg-white border-[#1E3A8A] ring-1 ring-[#1E3A8A] shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sparkles
                    className={`w-4 h-4 ${
                      config.mode === 'practice'
                        ? 'text-[#1E3A8A]'
                        : 'text-slate-500'
                    }`}
                  />
                  <span className="text-sm font-bold text-slate-900">
                    即時練習模式
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  每選完一題立即核對正誤並展開中文翻譯與文法詳解，適合平時邊做邊學。
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange('simulation')}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                  config.mode === 'simulation'
                    ? 'bg-white border-[#1E3A8A] ring-1 ring-[#1E3A8A] shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Clock
                    className={`w-4 h-4 ${
                      config.mode === 'simulation'
                        ? 'text-[#1E3A8A]'
                        : 'text-slate-500'
                    }`}
                  />
                  <span className="text-sm font-bold text-slate-900">
                    模擬考試模式
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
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
              <p className="text-xs font-medium text-slate-500">
                本次測驗試卷規格
              </p>
              <h3 className="text-xl font-bold text-slate-900">
                {selectedLevelInfo.title}（{selectedLevelInfo.gradeRange}）
              </h3>
              <p className="text-xs text-slate-500">
                {selectedLevelInfo.targetAudience}
              </p>
            </div>

            <dl className="divide-y divide-slate-100 border-t border-b border-slate-100 text-sm">
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500">出題來源</dt>
                <dd className="font-semibold text-slate-900">
                  {isAiMode ? 'Gemini AI 即時命題' : '內建精選題庫'}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500">測驗題型</dt>
                <dd className="font-semibold text-slate-900">
                  {CATEGORY_LABELS[config.category]}
                </dd>
              </div>
              {!isAiMode && (
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-slate-500">新舊題篩選</dt>
                  <dd className="font-semibold text-slate-900">
                    {REVIEW_FILTER_LABELS[reviewFilter]}
                  </dd>
                </div>
              )}
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500">出題數量</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {effectiveCount} 題（{isAiMode ? '即時生成' : '隨機抽題'}）
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500">作答模式</dt>
                <dd className="font-semibold text-slate-900">
                  {config.mode === 'practice'
                    ? '即時練習（附單題詳解）'
                    : '模擬考場（交卷後詳解）'}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500">預估作答時間</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  約 {Math.max(3, Math.round(effectiveCount * 1.2))} 分鐘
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
              className="w-full py-3.5 px-5 rounded-lg bg-[#1E3A8A] text-white font-semibold text-sm hover:bg-[#1E40AF] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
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

            <div className="flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
              <BookCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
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
                  onClick={onClearHistory}
                  className="text-xs text-slate-500 hover:text-rose-600 inline-flex items-center gap-1 cursor-pointer"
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
                      className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {lvlTitle} · {attempt.totalQuestions} 題
                        </p>
                        <p className="text-xs text-slate-500">{dateLabel}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-[#1E3A8A] tabular-nums">
                          {attempt.score} 分
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {attempt.correctCount}/{attempt.totalQuestions} 對
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
