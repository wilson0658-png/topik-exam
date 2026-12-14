import { AppView } from '../types/topik';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
  isExamActive: boolean;
  mistakeCount: number;
  primaryActionDisabled?: boolean;
}

export function Header({
  currentView,
  onNavigate,
  onPrimaryAction,
  primaryActionLabel,
  isExamActive,
  mistakeCount,
  primaryActionDisabled = false,
}: HeaderProps) {
  const navItems: { view: AppView; label: string }[] = [
    { view: 'setup', label: '測驗設定' },
    {
      view: 'mistakes',
      label: mistakeCount > 0 ? `錯題複習 (${mistakeCount})` : '錯題複習',
    },
    { view: 'guide', label: '等級指南' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('setup')}
          className="text-lg font-bold tracking-tight text-slate-900 hover:text-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E3A8A] rounded"
        >
          TOPIK 模擬考場
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => {
            const active = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E3A8A] rounded ${
                  active
                    ? 'text-[#1E3A8A] border-[#1E3A8A]'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            disabled={primaryActionDisabled}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E3A8A] ${
              isExamActive
                ? 'bg-[#1E3A8A] text-white hover:bg-[#1E40AF]'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {primaryActionLabel}
          </button>
        </div>
      </div>

      {/* Mobile secondary nav row kept minimal under 15% cap */}
      <nav className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-around gap-4 text-xs font-medium bg-white">
        {navItems.map((item) => {
          const active = currentView === item.view;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => onNavigate(item.view)}
              className={`py-1 px-2 whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'text-[#1E3A8A] font-semibold underline underline-offset-4'
                  : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
