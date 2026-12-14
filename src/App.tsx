import { useEffect, useMemo, useState } from 'react';
import {
  buildQuizQuestions,
  getFilteredQuestions,
  QUESTION_MAP,
} from './data/questions';
import {
  AppView,
  ExamAttempt,
  ExamConfig,
  TopikLevel,
  TopikQuestion,
} from './types/topik';
import { generateTopikQuestionsWithGemini } from './utils/aiGenerator';
import {
  addAttemptedIds,
  addMistakeIds,
  clearAttemptedIds,
  clearExamHistory,
  clearGeminiApiKey,
  loadAttemptedIds,
  loadBookmarkIds,
  loadCustomQuestions,
  loadExamHistory,
  loadGeminiApiKey,
  loadMistakeIds,
  removeMistakeId,
  saveCustomQuestions,
  saveExamAttempt,
  saveGeminiApiKey,
  toggleBookmarkId,
} from './utils/storage';
import { Header } from './components/Header';
import { SetupView } from './components/SetupView';
import { ExamView } from './components/ExamView';
import { ResultView } from './components/ResultView';
import { MistakesView } from './components/MistakesView';
import { GuideView } from './components/GuideView';

export default function App() {
  const [view, setView] = useState<AppView>('setup');
  const [config, setConfig] = useState<ExamConfig>({
    level: 'TOPIK_1',
    category: 'ALL',
    questionCount: 10,
    mode: 'practice',
    source: 'bank',
    aiTopic: '',
    reviewFilter: 'all',
  });

  // Active exam state
  const [activeQuestions, setActiveQuestions] = useState<TopikQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Result inspection state
  const [currentAttempt, setCurrentAttempt] = useState<ExamAttempt | null>(null);
  const [resultQuestions, setResultQuestions] = useState<TopikQuestion[]>([]);

  // Persisted user study records & BYOK AI state
  const [history, setHistory] = useState<ExamAttempt[]>(() => loadExamHistory());
  const [mistakeIds, setMistakeIds] = useState<string[]>(() => loadMistakeIds());
  const [bookmarkIds, setBookmarkIds] = useState<string[]>(() =>
    loadBookmarkIds()
  );
  const [attemptedIds, setAttemptedIds] = useState<string[]>(() =>
    loadAttemptedIds()
  );
  const [customQuestions, setCustomQuestions] = useState<TopikQuestion[]>(() =>
    loadCustomQuestions()
  );
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() =>
    loadGeminiApiKey()
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const questionMap = useMemo<Record<string, TopikQuestion>>(() => {
    if (customQuestions.length === 0) return QUESTION_MAP;
    const customEntries = customQuestions.map((q) => [q.id, q] as const);
    return {
      ...QUESTION_MAP,
      ...Object.fromEntries(customEntries),
    };
  }, [customQuestions]);

  // Timer ticks only during active exam
  useEffect(() => {
    if (view !== 'exam') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [view]);

  const startExamWithConfig = async (targetConfig: ExamConfig) => {
    if (targetConfig.source === 'ai') {
      if (isGenerating) return;
      setAiError(null);
      setIsGenerating(true);
      try {
        const generated = await generateTopikQuestionsWithGemini({
          apiKey: geminiApiKey,
          level: targetConfig.level,
          category: targetConfig.category,
          count: targetConfig.questionCount,
          topic: targetConfig.aiTopic,
        });
        const updatedCustom = saveCustomQuestions(generated);
        setCustomQuestions(updatedCustom);
        setConfig(targetConfig);
        setActiveQuestions(generated);
        setAnswers({});
        setElapsedSeconds(0);
        setView('exam');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        setAiError(
          err instanceof Error ? err.message : 'AI 出題失敗，請稍後再試。'
        );
      } finally {
        setIsGenerating(false);
      }
      return;
    }

    const selectedQuestions = buildQuizQuestions(
      targetConfig.level,
      targetConfig.category,
      targetConfig.questionCount,
      targetConfig.reviewFilter ?? 'all',
      attemptedIds
    );
    if (selectedQuestions.length === 0) return;

    setAiError(null);
    setConfig(targetConfig);
    setActiveQuestions(selectedQuestions);
    setAnswers({});
    setElapsedSeconds(0);
    setView('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startCustomQuestionSet = (questionsToRun: TopikQuestion[]) => {
    if (questionsToRun.length === 0) return;
    const shuffled = [...questionsToRun];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setActiveQuestions(shuffled);
    setAnswers({});
    setElapsedSeconds(0);
    setView('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAnswer = (questionId: string, optionIndex: number) => {
    // In practice mode, lock answer once chosen so user focuses on reading explanation
    if (config.mode === 'practice' && typeof answers[questionId] === 'number') {
      return;
    }
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmitExam = () => {
    const total = activeQuestions.length;
    let correctCount = 0;
    const wrongIds: string[] = [];

    activeQuestions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) {
        correctCount += 1;
      } else {
        wrongIds.push(q.id);
      }
    });

    const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    const attempt: ExamAttempt = {
      id: `attempt-${Date.now()}`,
      createdAt: new Date().toISOString(),
      config: { ...config, questionCount: total },
      questionIds: activeQuestions.map((q) => q.id),
      answers: { ...answers },
      elapsedSeconds,
      score,
      totalQuestions: total,
      correctCount,
    };

    const updatedHistory = saveExamAttempt(attempt);
    setHistory(updatedHistory);

    const answeredIds = activeQuestions
      .filter((q) => typeof answers[q.id] === 'number')
      .map((q) => q.id);
    if (answeredIds.length > 0) {
      const updatedAttempted = addAttemptedIds(answeredIds);
      setAttemptedIds(updatedAttempted);
    }

    if (wrongIds.length > 0) {
      const updatedMistakes = addMistakeIds(wrongIds);
      setMistakeIds(updatedMistakes);
    }

    setCurrentAttempt(attempt);
    setResultQuestions(activeQuestions);
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectAttempt = (attempt: ExamAttempt) => {
    const resolved = attempt.questionIds
      .map((id) => questionMap[id])
      .filter((q): q is TopikQuestion => Boolean(q));
    if (resolved.length === 0) return;

    setCurrentAttempt(attempt);
    setResultQuestions(resolved);
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = (id: string) => {
    const updated = toggleBookmarkId(id);
    setBookmarkIds(updated);
  };

  const handleRemoveMistake = (id: string) => {
    const updated = removeMistakeId(id);
    setMistakeIds(updated);
  };

  const handleClearHistory = () => {
    clearExamHistory();
    setHistory([]);
  };

  const handleClearAttemptedIds = () => {
    clearAttemptedIds();
    setAttemptedIds([]);
  };

  const handleHeaderPrimaryAction = () => {
    if (view === 'exam') {
      handleSubmitExam();
    } else if (view === 'setup') {
      startExamWithConfig(config);
    } else {
      setView('setup');
    }
  };

  const setupCanStart =
    config.source === 'ai'
      ? geminiApiKey.trim().length > 0 && !isGenerating
      : getFilteredQuestions(
          config.level,
          config.category,
          config.reviewFilter ?? 'all',
          attemptedIds
        ).length > 0;

  const primaryActionLabel =
    view === 'exam'
      ? '交卷評分'
      : view === 'setup'
      ? isGenerating
        ? 'AI 出題中...'
        : '立即開考'
      : '返回設定測驗';

  const handleQuickStartFromGuide = (
    level: Exclude<TopikLevel, 'MIXED'>
  ) => {
    const nextConfig: ExamConfig = {
      level,
      category: 'ALL',
      questionCount: 10,
      mode: 'practice',
      source: 'bank',
    };
    startExamWithConfig(nextConfig);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#0F172A]">
      <Header
        currentView={view}
        onNavigate={(nextView) => {
          setView(nextView);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onPrimaryAction={handleHeaderPrimaryAction}
        primaryActionLabel={primaryActionLabel}
        isExamActive={view === 'exam'}
        mistakeCount={mistakeIds.length}
        primaryActionDisabled={view === 'setup' && !setupCanStart}
      />

      <div className="flex-1">
        {view === 'setup' && (
          <SetupView
            config={config}
            onChangeConfig={(next) => {
              setAiError(null);
              setConfig(next);
            }}
            onStartExam={() => startExamWithConfig(config)}
            history={history}
            onInspectAttempt={handleInspectAttempt}
            onClearHistory={handleClearHistory}
            apiKey={geminiApiKey}
            onChangeApiKey={(nextKey) => {
              setAiError(null);
              setGeminiApiKey(nextKey);
              saveGeminiApiKey(nextKey);
            }}
            onClearApiKey={() => {
              setAiError(null);
              setGeminiApiKey('');
              clearGeminiApiKey();
            }}
            isGenerating={isGenerating}
            aiError={aiError}
            attemptedIds={attemptedIds}
            onClearAttemptedIds={handleClearAttemptedIds}
          />
        )}

        {view === 'exam' && (
          <ExamView
            questions={activeQuestions}
            config={config}
            answers={answers}
            elapsedSeconds={elapsedSeconds}
            bookmarkIds={bookmarkIds}
            onSelectAnswer={handleSelectAnswer}
            onToggleBookmark={handleToggleBookmark}
            onSubmitExam={handleSubmitExam}
            onQuitExam={() => setView('setup')}
          />
        )}

        {view === 'result' && currentAttempt && (
          <ResultView
            attempt={currentAttempt}
            questions={resultQuestions}
            bookmarkIds={bookmarkIds}
            onToggleBookmark={handleToggleBookmark}
            onRetryWrongQuestions={startCustomQuestionSet}
            onBackToSetup={() => setView('setup')}
          />
        )}

        {view === 'mistakes' && (
          <MistakesView
            mistakeIds={mistakeIds}
            bookmarkIds={bookmarkIds}
            questionMap={questionMap}
            onRemoveMistake={handleRemoveMistake}
            onToggleBookmark={handleToggleBookmark}
            onPracticeQuestions={startCustomQuestionSet}
            onBackToSetup={() => setView('setup')}
          />
        )}

        {view === 'guide' && (
          <GuideView onStartLevel={handleQuickStartFromGuide} />
        )}
      </div>

      <footer className="border-t border-slate-200 bg-white mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-[13px] text-slate-600">
          <span>TOPIK 韓檢模擬考場 · 支援 TOPIK I (1–2 級) 與 TOPIK II (3–6 級)</span>
          <span>作答紀錄與錯題筆記儲存於本機瀏覽器</span>
        </div>
      </footer>
    </div>
  );
}
