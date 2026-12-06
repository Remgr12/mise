import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { todayIsoDate } from '../lib/erpnext';
import { isLowStock } from '../lib/stockFilter';

export function ShiftScreen() {
  const {
    items,
    todayEntries,
    checklist,
    toggleChecklistItem,
    resetChecklist,
    setActiveTab,
  } = useApp();

  const lowStockCount = items.filter(isLowStock).length;
  const wasteEntries = todayEntries.filter((e) => e.stock_entry_type === 'Material Issue');
  const restockEntries = todayEntries.filter((e) => e.stock_entry_type === 'Material Receipt');
  const doneCount = checklist.filter((c) => c.done).length;
  const progressPct = checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex items-baseline justify-between">
        <h1 className="text-lg font-bold text-slate-900">Shift Summary</h1>
        <span className="text-xs font-medium text-slate-500">{todayIsoDate()}</span>
      </div>

      {/* Compact KPI Row */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setActiveTab('stock')}
          className={`rounded-2xl border p-3.5 text-left active:scale-[0.98] transition ${
            lowStockCount > 0
              ? 'bg-red-50 border-red-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <AlertTriangle
              className={`w-3.5 h-3.5 ${lowStockCount > 0 ? 'text-red-500' : 'text-slate-400'}`}
            />
            Low Stock
          </div>
          <p
            className={`text-2xl font-bold mt-1 tabular-nums ${
              lowStockCount > 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {lowStockCount}
          </p>
        </button>

        <div className="rounded-2xl bg-white border border-slate-200 p-3.5">
          <p className="text-[11px] font-semibold text-slate-500">Waste Logs</p>
          <p className="text-2xl font-bold text-rose-600 mt-1 tabular-nums">
            {wasteEntries.length}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-3.5">
          <p className="text-[11px] font-semibold text-slate-500">Restocks</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 tabular-nums">
            {restockEntries.length}
          </p>
        </div>
      </div>

      {/* Interactive Closing Checklist */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-sm text-slate-900">Closing Checklist</h2>
            <p className="text-xs text-slate-500">
              {doneCount} of {checklist.length} completed ({progressPct}%)
            </p>
          </div>
          <button
            type="button"
            onClick={resetChecklist}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 px-2.5 py-1.5 rounded-lg bg-slate-100 active:bg-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="h-1 bg-slate-100">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="divide-y divide-slate-100">
          {checklist.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleChecklistItem(item.id)}
              className="w-full flex items-start gap-3 px-4 py-3.5 text-left active:bg-slate-50 transition"
            >
              <span
                className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${
                  item.done
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-slate-300 bg-white'
                }`}
              >
                {item.done && <Check className="w-4 h-4 stroke-[2.8]" />}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold leading-snug ${
                    item.done ? 'line-through text-slate-400' : 'text-slate-900'
                  }`}
                >
                  {item.label}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{item.detail}</p>
              </div>
              {item.completedAt && (
                <span className="text-[11px] font-mono text-emerald-600 shrink-0 mt-0.5">
                  {item.completedAt}
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Today's Submitted Entries */}
      <section className="space-y-2.5">
        <h2 className="font-bold text-sm text-slate-900">Today&apos;s Stock Entries</h2>

        {todayEntries.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500">
            No waste or restock entries submitted today yet.
          </div>
        ) : (
          <div className="space-y-2">
            {todayEntries.map((entry, idx) => {
              const isWaste = entry.stock_entry_type === 'Material Issue';
              return (
                <div
                  key={`${entry.name}-${entry.item_code}-${idx}`}
                  className="rounded-2xl bg-white border border-slate-200 px-4 py-3 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isWaste
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-emerald-50 text-emerald-600'
                      }`}
                    >
                      {isWaste ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownLeft className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {entry.item_name}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        {entry.reason && (
                          <span className="rounded-md bg-rose-100 text-rose-700 px-1.5 py-0.5 text-[10px] font-bold">
                            {entry.reason}
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-slate-400">
                          {entry.posting_time.slice(0, 5)} · {entry.name}
                        </span>
                      </div>
                      {entry.remarks && (
                        <p className="text-xs text-slate-500 mt-1 break-words">{entry.remarks}</p>
                      )}
                    </div>
                  </div>

                  <span
                    className={`text-sm font-bold shrink-0 tabular-nums ${
                      isWaste ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {isWaste ? '-' : '+'}
                    {entry.qty} {entry.uom}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
