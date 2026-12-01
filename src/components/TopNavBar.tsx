import { ArrowLeft } from 'lucide-react';
import type { NavTab } from '../types/evaluation';
import { SchoolBrand } from './brand/SchoolBrand';

interface TopNavBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isAuthenticated: boolean;
  isCounselor: boolean;
  pendingAuditCount: number;
  onPrimaryAction: () => void;
}

export function TopNavBar({
  activeTab,
  onSelectTab,
  isAuthenticated,
  isCounselor,
  pendingAuditCount,
  onPrimaryAction,
}: TopNavBarProps) {
  const navItems: { id: NavTab; label: string }[] = !isAuthenticated
    ? [
        { id: 'overview', label: '得分总览' },
        { id: 'rules', label: '综测细则' },
      ]
    : isCounselor
    ? [
        {
          id: 'counselor',
          label: pendingAuditCount > 0 ? `审核工作台 (${pendingAuditCount})` : '审核工作台',
        },
        { id: 'rules', label: '综测细则' },
      ]
    : [
        { id: 'overview', label: '得分总览' },
        { id: 'submissions', label: '材料申报' },
        { id: 'rules', label: '综测细则' },
      ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-xl border-b border-black/[0.06]">
      <div className="max-w-[1200px] mx-auto px-6 h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-8">
        {/* Zone 1: School brand + current module title */}
        <a
          href="./index.html"
          className="justify-self-start min-w-0 hover:opacity-85 transition-opacity"
        >
          <SchoolBrand title="综测系统" />
        </a>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 justify-self-center" aria-label="主导航">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-[#1D1D1F]' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#0071E3] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA (hidden on the submissions tab, which owns its own action) */}
        <div className="col-start-3 justify-self-end shrink-0 flex items-center gap-4">
          {isAuthenticated && (
            <a
              href="./index.html"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#86868B] hover:text-[#1D1D1F] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回学工系统
            </a>
          )}
          {!(isAuthenticated && (activeTab === 'submissions' || isCounselor)) && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="px-4 py-2 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED] active:scale-[0.98] transition-all apple-ease whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? (isCounselor ? '审核工作台' : '申报加分') : '登录账号'}
            </button>
          )}
        </div>
      </div>

      {/* Mobile horizontal nav row only when authenticated */}
      {isAuthenticated && (
        <div className="md:hidden border-t border-black/[0.05] px-4 py-2 flex items-center gap-4 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 px-2 rounded-lg transition-colors cursor-pointer ${
                  isActive ? 'bg-black/[0.06] text-[#1D1D1F]' : 'text-[#6E6E73]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <a
            href="./index.html"
            className="inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 py-1 px-2 rounded-lg text-[#86868B]"
          >
            <ArrowLeft className="w-3 h-3" />
            返回学工系统
          </a>
        </div>
      )}
    </header>
  );
}
