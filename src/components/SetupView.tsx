import { Clock, BookCheck, Sparkles, ArrowRight, History, Trash2 } from 'lucide-react';
import {
  CATEGORY_LABELS,
  LEVEL_METADATA,
  getFilteredQuestions,
} from '../data/questions';
import {
  ExamAttempt,
  ExamConfig,
  ExamMode,
  QuestionCategory,
  TopikLevel,
} from '../types/topik';

interface SetupViewProps {
  config: ExamConfig;
  onChangeConfig: (next: ExamConfig) => void;
  onStartExam: () => void;
  history: ExamAttempt[];
  onInspectAttempt: (attempt: ExamAttempt) => void;
  onClearHistory: () => void;
}

const QUESTION_COUNTS = [5, 10, 15, 20];

export function SetupView({
  config,
  onChangeConfig,
  onStartExam,
  history,
  onInspectAttempt,
  onClearHistory,
}: SetupViewProps) {
  const availablePool = getFilteredQuestions(config.level, config.category);
  const availableCount = availablePool.length;
  const effectiveCount = Math.min(config.questionCount, availableCount);
  const selectedLevelInfo =
    LEVEL_METADATA.find((l) => l.id === config.level) ?? LEVEL_METADATA[0];

  const handleLevelChange = (level: TopikLevel) => {
    const poolSize = getFilteredQuestions(level, config.category).length;
    onChangeConfig({
      ...config,
      level,
      questionCount: Math.min(config.questionCount, Math.max(5, poolSize)),
    });
  };

  const handleCategoryChange = (category: QuestionCategory | 'ALL') => {
    const poolSize = getFilteredQuestions(config.level, category).length;
    onChangeConfig({
      ...config,
      category,
      questionCount:
        poolSize < config.questionCount ? poolSize : config.questionCount,
    });
  };

  const handleModeChange = (mode: ExamMode) => {
    onChangeConfig({ ...config, mode });
  };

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
          {/* Step 1: Level Selection */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                01. 選擇考試等級
              </h2>
              <span className="text-xs text-slate-500">
                題庫共收錄 60 道精選試題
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
                        {lvl.gradeRange} · {count} 題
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
                      disabled={count === 0}
                      className={`px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                        active
                          ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {CATEGORY_LABELS[cat]} ({count})
                    </button>
                  );
                }
              )}
            </div>
          </section>

          {/* Step 3: Question Count */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                03. 選擇測驗題數
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                目前條件可用題數：{availableCount} 題
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {QUESTION_COUNTS.map((cnt) => {
                const isEnough = availableCount >= cnt;
                const active = config.questionCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, questionCount: cnt })
                    }
                    disabled={!isEnough}
                    className={`py-3 px-3 rounded-lg border text-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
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
            {availableCount < 10 && availableCount > 0 && (
              <p className="text-xs text-slate-500">
                提示：單一細項題型題數較少，系統將自動抽取該篩選條件下所有可用試題（共{' '}
                {availableCount} 題），或選擇「全部題型」進行 10–20 題完整練習。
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
                <dt className="text-slate-500">測驗題型</dt>
                <dd className="font-semibold text-slate-900">
                  {CATEGORY_LABELS[config.category]}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500">出題數量</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {effectiveCount} 題（隨機抽題）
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

            <button
              type="button"
              onClick={onStartExam}
              disabled={effectiveCount === 0}
              className="w-full py-3.5 px-5 rounded-lg bg-[#1E3A8A] text-white font-semibold text-sm hover:bg-[#1E40AF] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              <span>開始本次測驗（{effectiveCount} 題）</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
              <BookCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                系統將自動把答錯題目收錄至「錯題複習」，並支援考場內一鍵朗讀韓文題幹。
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
