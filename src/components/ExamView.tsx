import { useEffect, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  CheckCircle2,
  XCircle,
  Send,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../data/questions';
import { ExamConfig, TopikQuestion } from '../types/topik';
import { isSpeechSupported, speakKorean, stopKoreanSpeech } from '../utils/speech';
import { ExplanationCard } from './ExplanationCard';
import { ListeningPlayer } from './ListeningPlayer';

interface ExamViewProps {
  questions: TopikQuestion[];
  config: ExamConfig;
  answers: Record<string, number>;
  elapsedSeconds: number;
  bookmarkIds: string[];
  onSelectAnswer: (questionId: string, optionIndex: number) => void;
  onToggleBookmark: (questionId: string) => void;
  onSubmitExam: () => void;
  onQuitExam: () => void;
}

const OPTION_CIRCLES = ['①', '②', '③', '④'];

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Safely render text that may contain <u>...</u> underline spans without raw HTML injection.
 */
function renderFormattedKorean(text: string) {
  const parts = text.split(/(<u>.*?<\/u>)/g);
  return parts.map((part, i) => {
    if (part.startsWith('<u>') && part.endsWith('</u>')) {
      const inner = part.slice(3, -4);
      return (
        <span
          key={i}
          className="underline decoration-2 decoration-[#1E3A8A] underline-offset-4 font-semibold"
        >
          {inner}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function ExamView({
  questions,
  config,
  answers,
  elapsedSeconds,
  bookmarkIds,
  onSelectAnswer,
  onToggleBookmark,
  onSubmitExam,
  onQuitExam,
}: ExamViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;
  const speechAvailable = isSpeechSupported();

  useEffect(() => {
    stopKoreanSpeech();
    setIsSpeaking(false);
  }, [currentIndex]);

  useEffect(() => {
    return () => {
      stopKoreanSpeech();
    };
  }, []);

  if (!currentQuestion) {
    return null;
  }

  const selectedOption = answers[currentQuestion.id];
  const isAnswered = typeof selectedOption === 'number';
  const showInstantExplanation = config.mode === 'practice' && isAnswered;
  const isBookmarked = bookmarkIds.includes(currentQuestion.id);

  const handleSpeakQuestion = () => {
    if (isSpeaking) {
      stopKoreanSpeech();
      setIsSpeaking(false);
      return;
    }
    const textToRead = [currentQuestion.passage, currentQuestion.prompt]
      .filter(Boolean)
      .join('. ');
    speakKorean(
      textToRead,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
  };

  const handleTriggerSubmit = () => {
    if (unansweredCount > 0 && !confirmSubmit) {
      setConfirmSubmit(true);
      return;
    }
    stopKoreanSpeech();
    onSubmitExam();
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Question Sheet */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 sm:p-8 space-y-6">
          {/* Question Meta Header — clean unboxed text */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="text-slate-900 font-semibold text-sm tabular-nums">
                第 {currentIndex + 1} / {questions.length} 題
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.gradeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[currentQuestion.category]}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.questionTypeLabel}</span>
            </div>

            <div className="flex items-center gap-2">
              {speechAvailable && !currentQuestion.audio && (
                <button
                  type="button"
                  onClick={handleSpeakQuestion}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isSpeaking
                      ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>停止朗讀</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>朗讀韓文</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => onToggleBookmark(currentQuestion.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isBookmarked
                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <Bookmark
                  className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-500 text-amber-600' : ''}`}
                />
                <span>{isBookmarked ? '已收藏' : '收藏'}</span>
              </button>
            </div>
          </div>

          {/* Korean Instruction */}
          <p className="font-korean text-sm font-medium text-slate-600">
            ※ {currentQuestion.instruction}
          </p>

          {/* Listening Audio (real human recording) */}
          {currentQuestion.audio && (
            <ListeningPlayer key={currentQuestion.id} audio={currentQuestion.audio} />
          )}

          {/* Optional Passage Box */}
          {currentQuestion.passage && (
            <div className="p-5 rounded-lg bg-slate-50 border border-slate-200/90 font-korean text-[15px] leading-8 text-slate-900 whitespace-pre-line">
              {renderFormattedKorean(currentQuestion.passage)}
            </div>
          )}

          {/* Question Prompt */}
          <div className="font-korean text-base sm:text-lg font-medium leading-8 text-slate-900 whitespace-pre-line">
            {renderFormattedKorean(currentQuestion.prompt)}
          </div>

          {/* Options ① ② ③ ④ */}
          <div className="space-y-3 pt-1">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrectOption = idx === currentQuestion.correctIndex;

              let buttonStyle =
                'bg-white border-slate-200 hover:border-slate-400 text-slate-900';

              if (showInstantExplanation) {
                if (isCorrectOption) {
                  buttonStyle =
                    'bg-emerald-50/70 border-emerald-500 text-emerald-950 font-medium';
                } else if (isSelected && !isCorrectOption) {
                  buttonStyle =
                    'bg-rose-50/70 border-rose-500 text-rose-950';
                } else {
                  buttonStyle = 'bg-white border-slate-200 text-slate-500';
                }
              } else if (isSelected) {
                buttonStyle =
                  'bg-[#1E3A8A]/5 border-[#1E3A8A] ring-1 ring-[#1E3A8A] text-slate-900 font-medium';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectAnswer(currentQuestion.id, idx)}
                  className={`w-full min-h-[48px] text-left px-4 py-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${buttonStyle}`}
                >
                  <div className="flex items-baseline gap-3">
                    <span
                      className={`text-base font-semibold shrink-0 ${
                        showInstantExplanation && isCorrectOption
                          ? 'text-emerald-700'
                          : showInstantExplanation && isSelected
                          ? 'text-rose-700'
                          : isSelected
                          ? 'text-[#1E3A8A]'
                          : 'text-slate-500'
                      }`}
                    >
                      {OPTION_CIRCLES[idx]}
                    </span>
                    <span className="font-korean text-[15px] leading-relaxed">
                      {opt}
                    </span>
                  </div>

                  {showInstantExplanation && isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>正解</span>
                    </span>
                  )}
                  {showInstantExplanation && isSelected && !isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 shrink-0">
                      <XCircle className="w-4 h-4" />
                      <span>你的選擇</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Explanation in Practice Mode */}
          {showInstantExplanation && (
            <ExplanationCard
              question={currentQuestion}
              selectedIndex={selectedOption}
            />
          )}

          {/* Bottom Prev/Next Navigation */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>上一題</span>
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) =>
                    Math.min(questions.length - 1, prev + 1)
                  )
                }
                className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>下一題</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleTriggerSubmit}
                className="px-5 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#1E40AF] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>交卷並查看詳解</span>
              </button>
            )}
          </div>
        </section>

        {/* Right: OMR Answer Sheet & Progress */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">作答計時</p>
                <p className="font-mono-tabular text-xl font-semibold text-slate-900">
                  {formatTime(elapsedSeconds)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">作答進度</p>
                <p className="font-mono-tabular text-xl font-semibold text-[#1E3A8A]">
                  {answeredCount} / {questions.length}
                </p>
              </div>
            </div>

            {/* OMR Grid */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-600">
                題號快速跳轉（OMR 答案卡）
              </p>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const ans = answers[q.id];
                  const hasAns = typeof ans === 'number';
                  const isCurrent = idx === currentIndex;
                  const isPracticeCorrect =
                    config.mode === 'practice' &&
                    hasAns &&
                    ans === q.correctIndex;
                  const isPracticeWrong =
                    config.mode === 'practice' &&
                    hasAns &&
                    ans !== q.correctIndex;

                  let cellClass =
                    'bg-white border-slate-200 text-slate-600 hover:border-slate-400';

                  if (isPracticeCorrect) {
                    cellClass =
                      'bg-emerald-50 border-emerald-400 text-emerald-800 font-semibold';
                  } else if (isPracticeWrong) {
                    cellClass =
                      'bg-rose-50 border-rose-400 text-rose-800 font-semibold';
                  } else if (hasAns) {
                    cellClass =
                      'bg-[#1E3A8A]/10 border-[#1E3A8A] text-[#1E3A8A] font-semibold';
                  }

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setConfirmSubmit(false);
                        setCurrentIndex(idx);
                      }}
                      className={`h-10 rounded-lg border text-sm font-mono-tabular transition-all cursor-pointer ${cellClass} ${
                        isCurrent ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit Confirmation Warning if unanswered */}
            {confirmSubmit && unansweredCount > 0 && (
              <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
                <p className="text-xs font-medium text-amber-900">
                  尚有 {unansweredCount} 題未作答，確定要直接交卷嗎？
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      stopKoreanSpeech();
                      onSubmitExam();
                    }}
                    className="px-3 py-1.5 rounded-md bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800 cursor-pointer"
                  >
                    確定交卷
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSubmit(false)}
                    className="px-3 py-1.5 rounded-md bg-white border border-amber-300 text-xs font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    繼續作答
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleTriggerSubmit}
                className="w-full py-3 px-4 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer"
              >
                交卷評分與查看完整詳解
              </button>
              <button
                type="button"
                onClick={() => {
                  stopKoreanSpeech();
                  onQuitExam();
                }}
                className="w-full py-2.5 px-4 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                放棄本次作答並返回設定
              </button>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
