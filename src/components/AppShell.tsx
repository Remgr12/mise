import type { ReactNode } from 'react';
import {
  ClipboardCheck,
  FlaskConical,
  Package,
  PackagePlus,
  RefreshCw,
  Settings,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppTab } from '../types';

const TABS: Array<{ id: AppTab; label: string; icon: typeof Package }> = [
  { id: 'stock', label: 'Stock', icon: Package },
  { id: 'waste', label: 'Waste', icon: Trash2 },
  { id: 'restock', label: 'Restock', icon: PackagePlus },
  { id: 'shift', label: 'Shift', icon: ClipboardCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    activeTab,
    setActiveTab,
    activeWarehouse,
    demoMode,
    loadingData,
    refreshData,
    items,
  } = useApp();

  const lowStockCount = items.filter(
    (item) => item.reorder_level > 0 && item.actual_qty <= item.reorder_level
  ).length;

  return (
    <div className="h-full flex flex-col bg-slate-50">
      {/* Top Safe-Area Header */}
      <header className="bg-slate-900 text-white pt-safe shrink-0 shadow-xs">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
            <span className="font-bold tracking-tight text-base shrink-0">mise</span>
            {activeWarehouse && (
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="truncate text-xs bg-slate-800 text-slate-200 px-2.5 py-1 rounded-full max-w-[180px]"
              >
                {activeWarehouse}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {demoMode && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 text-[11px] font-semibold">
                <FlaskConical className="w-3 h-3" />
                DEMO
              </span>
            )}
            <button
              type="button"
              onClick={refreshData}
              disabled={loadingData}
              aria-label="Refresh inventory"
              className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-slate-200 active:scale-95 disabled:opacity-50 transition"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Screen Area */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-lg mx-auto px-4 py-4 pb-6">{children}</div>
      </main>

      {/* Bottom Safe-Area Tab Navigation */}
      <nav
        aria-label="Primary navigation"
        className="bg-white border-t border-slate-200 pb-safe shrink-0"
      >
        <div className="max-w-lg mx-auto grid grid-cols-5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 min-h-[58px] transition ${
                  active ? 'text-slate-900' : 'text-slate-400'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                  {tab.id === 'stock' && lowStockCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {lowStockCount}
                    </span>
                  )}
                </div>
                <span className={`text-[11px] leading-none ${active ? 'font-semibold' : 'font-medium'}`}>
                  {tab.label}
                </span>
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-slate-900" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
