import { CheckCircle2, XCircle, BookOpen, Languages, Lightbulb, Headphones } from 'lucide-react';
import { TopikQuestion } from '../types/topik';

interface ExplanationCardProps {
  question: TopikQuestion;
  selectedIndex?: number;
}

const OPTION_CIRCLES = ['①', '②', '③', '④'];

export function ExplanationCard({ question, selectedIndex }: ExplanationCardProps) {
  const isAnswered = typeof selectedIndex === 'number';
  const isCorrect = isAnswered && selectedIndex === question.correctIndex;

  return (
    <div className="mt-6 pt-6 border-t border-slate-200 space-y-6">
      {/* Verification Status Line — dual-coded with icon + explicit text */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {isAnswered ? (
            isCorrect ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>答對 · 正解為 {OPTION_CIRCLES[question.correctIndex]}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-700">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>
                  答錯 · 你的選擇 {OPTION_CIRCLES[selectedIndex]} / 正解{' '}
                  {OPTION_CIRCLES[question.correctIndex]}
                </span>
              </span>
            )
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>未作答 · 正解為 {OPTION_CIRCLES[question.correctIndex]}</span>
            </span>
          )}
        </div>
        <span className="text-xs text-slate-500">
          {question.gradeLabel} · {question.questionTypeLabel}
        </span>
      </div>

      {/* Listening transcript */}
      {question.audio && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 tracking-wide">
            <Headphones className="w-3.5 h-3.5 text-[#1E3A8A]" />
            <span>音檔原文</span>
          </div>
          <p className="font-korean text-[15px] leading-8 text-slate-900 whitespace-pre-line bg-slate-50 p-4 rounded-lg border border-slate-200/80">
            {question.audio.transcript.split(' / ').join('\n')}
          </p>
          <p className="text-[11px] text-slate-500">
            音源：
            <a
              href="https://huggingface.co/datasets/Bingsu/KSS_Dataset"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-slate-700"
            >
              {question.audio.credit}
            </a>
          </p>
        </div>
      )}

      {/* Translation */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 tracking-wide">
          <Languages className="w-3.5 h-3.5 text-[#1E3A8A]" />
          <span>題目中文翻譯</span>
        </div>
        <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line bg-slate-50 p-4 rounded-lg border border-slate-200/80">
          {question.explanation.translation}
        </p>
      </div>

      {/* Core Explanation */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 tracking-wide">
          <Lightbulb className="w-3.5 h-3.5 text-[#1E3A8A]" />
          <span>考點詳解</span>
        </div>
        <p className="text-sm leading-relaxed text-slate-800">
          {question.explanation.summary}
        </p>
      </div>

      {/* Key Vocabulary & Grammar */}
      {question.explanation.keyPoints.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 tracking-wide">
            <BookOpen className="w-3.5 h-3.5 text-[#1E3A8A]" />
            <span>核心語法與關鍵詞彙</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {question.explanation.keyPoints.map((kp, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg border border-slate-200 bg-white space-y-1"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-korean text-sm font-semibold text-slate-900">
                    {kp.term}
                  </span>
                </div>
                <p className="text-xs text-slate-700 font-medium">{kp.meaning}</p>
                {kp.note && (
                  <p className="text-xs text-slate-500 leading-snug">{kp.note}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Option-by-option Analysis */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-slate-500 tracking-wide">
          選項逐一辨析
        </div>
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-white overflow-hidden">
          {question.options.map((opt, idx) => {
            const isRightOption = idx === question.correctIndex;
            const isUserWrongChoice = isAnswered && idx === selectedIndex && !isRightOption;
            return (
              <div
                key={idx}
                className={`p-3.5 text-sm space-y-1 ${
                  isRightOption
                    ? 'bg-emerald-50/50'
                    : isUserWrongChoice
                    ? 'bg-rose-50/40'
                    : 'bg-white'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`font-semibold ${
                        isRightOption
                          ? 'text-emerald-700'
                          : isUserWrongChoice
                          ? 'text-rose-700'
                          : 'text-slate-700'
                      }`}
                    >
                      {OPTION_CIRCLES[idx]}
                    </span>
                    <span className="font-korean font-medium text-slate-900">
                      {opt}
                    </span>
                    <span className="text-xs text-slate-500">
                      （{question.explanation.optionTranslations[idx]}）
                    </span>
                  </div>
                  {isRightOption && (
                    <span className="text-xs font-semibold text-emerald-700">
                      正確答案
                    </span>
                  )}
                  {isUserWrongChoice && (
                    <span className="text-xs font-semibold text-rose-700">
                      你的選項
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pl-6">
                  {question.explanation.distractorNotes[idx]}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
