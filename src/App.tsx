import { useEffect, useState } from 'react';
import {
  buildQuizQuestions,
  QUESTION_MAP,
} from './data/questions';
import {
  AppView,
  ExamAttempt,
  ExamConfig,
  TopikLevel,
  TopikQuestion,
} from './types/topik';
import {
  addMistakeIds,
  clearExamHistory,
  loadBookmarkIds,
  loadExamHistory,
  loadMistakeIds,
  removeMistakeId,
  saveExamAttempt,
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
  });

  // Active exam state
  const [activeQuestions, setActiveQuestions] = useState<TopikQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Result inspection state
  const [currentAttempt, setCurrentAttempt] = useState<ExamAttempt | null>(null);
  const [resultQuestions, setResultQuestions] = useState<TopikQuestion[]>([]);

  // Persisted user study records
  const [history, setHistory] = useState<ExamAttempt[]>(() => loadExamHistory());
  const [mistakeIds, setMistakeIds] = useState<string[]>(() => loadMistakeIds());
  const [bookmarkIds, setBookmarkIds] = useState<string[]>(() =>
    loadBookmarkIds()
  );

  // Timer ticks only during active exam
  useEffect(() => {
    if (view !== 'exam') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [view]);

  const startExamWithConfig = (targetConfig: ExamConfig) => {
    const selectedQuestions = buildQuizQuestions(
      targetConfig.level,
      targetConfig.category,
      targetConfig.questionCount
    );
    if (selectedQuestions.length === 0) return;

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
      .map((id) => QUESTION_MAP[id])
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

  const handleHeaderPrimaryAction = () => {
    if (view === 'exam') {
      handleSubmitExam();
    } else if (view === 'setup') {
      startExamWithConfig(config);
    } else {
      setView('setup');
    }
  };

  const primaryActionLabel =
    view === 'exam'
      ? '交卷評分'
      : view === 'setup'
      ? '立即開考'
      : '返回設定測驗';

  const handleQuickStartFromGuide = (
    level: Exclude<TopikLevel, 'MIXED'>
  ) => {
    const nextConfig: ExamConfig = {
      level,
      category: 'ALL',
      questionCount: 10,
      mode: 'practice',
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
      />

      <div className="flex-1">
        {view === 'setup' && (
          <SetupView
            config={config}
            onChangeConfig={setConfig}
            onStartExam={() => startExamWithConfig(config)}
            history={history}
            onInspectAttempt={handleInspectAttempt}
            onClearHistory={handleClearHistory}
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
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>TOPIK 韓檢模擬考場 · 支援 TOPIK I (1–2 級) 與 TOPIK II (3–6 級)</span>
          <span>作答紀錄與錯題筆記儲存於本機瀏覽器</span>
        </div>
      </footer>
    </div>
  );
}
