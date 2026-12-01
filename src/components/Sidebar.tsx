import React from 'react';
import {
  BarChart3,
  Database,
  Flag,
  LayoutDashboard,
  TrendingUp,
  Trophy,
  Upload,
  FileCode2,
} from 'lucide-react';
import { F1DatasetStore, PageKey } from '../types/f1';

interface SidebarProps {
  activePage: PageKey;
  onSelectPage: (page: PageKey) => void;
  store: F1DatasetStore;
  onOpenDatasetManager: () => void;
  onOpenPythonKit: () => void;
}

const NAV_ITEMS: { key: PageKey; label: string; icon: React.FC<{ className?: string }> }[] = [
  { key: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { key: 'drivers', label: 'Driver Analysis', icon: Trophy },
  { key: 'constructors', label: 'Constructor Analysis', icon: BarChart3 },
  { key: 'races', label: 'Race Analysis', icon: Flag },
  { key: 'trends', label: 'Championship Trends', icon: TrendingUp },
  { key: 'explorer', label: 'Data Explorer', icon: Database },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  store,
  onOpenDatasetManager,
  onOpenPythonKit,
}) => {
  const loadedCount = Object.values(store.validation).filter((v) => v.valid).length;

  return (
    <aside className="w-full lg:w-[264px] shrink-0 bg-[#101216] border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col justify-between">
      <div>
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-white/[0.08] flex items-center gap-3">
          <svg
            width="34"
            height="24"
            viewBox="0 0 34 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <path d="M2 20L10.5 4H26L22.5 9.5H13.5L7.5 20H2Z" fill="#E10600" />
            <path d="M14.5 20L19 12H31L27.5 17H21L19.2 20H14.5Z" fill="#F4F5F7" />
          </svg>
          <div className="min-w-0">
            <h1 className="font-[family-name:var(--font-display)] text-lg font-bold tracking-wide text-white leading-tight whitespace-nowrap">
              F1 CHAMPIONSHIP
            </h1>
            <p className="text-[11px] text-[#94A3B8] tracking-wider font-medium whitespace-nowrap">
              ANALYTICS PLATFORM
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectPage(item.key)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E10600] ${
                  isActive
                    ? 'bg-[#E10600] text-white'
                    : 'text-[#CBD5E1] hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Dataset Status & Actions */}
      <div className="p-4 border-t border-white/[0.08] flex flex-col gap-3">
        <div className="text-xs text-[#94A3B8] space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[#CBD5E1]">Dataset Source</span>
            <span className="font-mono tabular-nums text-white">{loadedCount}/6 CSVs</span>
          </div>
          <p className="text-[11px] text-[#94A3B8] leading-relaxed">
            {store.sourceMode === 'sample'
              ? 'Sample demonstration data active'
              : store.sourceMode === 'uploaded'
              ? 'User-uploaded CSV datasets active'
              : 'No CSV files loaded'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenDatasetManager}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1A1D24] hover:bg-[#232730] text-white border border-white/[0.1] transition-colors whitespace-nowrap"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Manage CSV Datasets</span>
        </button>

        <button
          type="button"
          onClick={onOpenPythonKit}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-transparent hover:bg-white/[0.05] text-[#CBD5E1] border border-white/[0.08] transition-colors whitespace-nowrap"
        >
          <FileCode2 className="w-3.5 h-3.5" />
          <span>Streamlit Python Code</span>
        </button>
      </div>
    </aside>
  );
};
