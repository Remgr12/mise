import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  LogOut,
  RotateCcw,
  Terminal,
  Trash2,
  User,
  Warehouse as WarehouseIcon,
} from 'lucide-react';
import { APP_VERSION, useApp } from '../context/AppContext';

export function SettingsScreen() {
  const {
    auth,
    warehouses,
    activeWarehouse,
    devMode,
    demoMode,
    apiLogs,
    selectWarehouse,
    signOut,
    setDevMode,
    setDemoMode,
    resetDemoData,
    clearLogs,
  } = useApp();

  const [versionTaps, setVersionTaps] = useState(0);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [resetFeedback, setResetFeedback] = useState(false);
  const [switchingWh, setSwitchingWh] = useState<string | null>(null);

  const handleWarehouseSwitch = async (name: string) => {
    if (name === activeWarehouse) return;
    setSwitchingWh(name);
    try {
      await selectWarehouse(name);
    } finally {
      setSwitchingWh(null);
    }
  };

  const handleVersionTap = async () => {
    const next = versionTaps + 1;
    setVersionTaps(next);
    if (next >= 5 && !devMode) {
      await setDevMode(true);
    }
  };

  const handleResetDemo = async () => {
    await resetDemoData();
    setResetFeedback(true);
    setTimeout(() => setResetFeedback(false), 2000);
  };

  return (
    <div className="space-y-5">
      <h1 className="text-lg font-bold text-slate-900">Settings</h1>

      {/* Active Warehouse Switcher */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
          <WarehouseIcon className="w-4 h-4 text-slate-500" />
          <h2 className="font-bold text-sm text-slate-900">Active Warehouse</h2>
        </div>

        <div className="divide-y divide-slate-100">
          {warehouses.map((wh) => {
            const active = wh.name === activeWarehouse;
            return (
              <button
                key={wh.name}
                type="button"
                disabled={switchingWh !== null}
                onClick={() => handleWarehouseSwitch(wh.name)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left active:bg-slate-50 disabled:opacity-60 transition"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {wh.warehouse_name || wh.name}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{wh.name}</p>
                </div>
                {active && (
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Account & Connection */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900 truncate">
              {demoMode ? 'Demo Kitchen Staff' : auth?.username || 'Not signed in'}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {demoMode ? 'Offline Demo Sandbox' : auth?.serverUrl}
            </p>
            {!demoMode && auth && (
              <span className="inline-block mt-1 rounded-md bg-slate-100 text-slate-600 px-2 py-0.5 text-[10px] font-semibold uppercase">
                {auth.method === 'token' ? 'API Token' : 'Session Login'}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={signOut}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 text-red-700 font-semibold py-3 text-sm active:bg-red-100 transition"
        >
          <LogOut className="w-4 h-4" />
          {demoMode ? 'Exit Demo & Return to Login' : 'Sign Out'}
        </button>
      </section>

      {/* Advanced Section (Developer Mode switch) */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-700">Advanced</span>
          {advancedOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {advancedOpen && (
          <div className="px-4 pb-4 pt-1 border-t border-slate-100 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-900">Developer Mode</p>
              <p className="text-xs text-slate-500">
                Unlock offline demo sandbox and API request logs
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={devMode}
              onClick={() => setDevMode(!devMode)}
              className={`w-12 h-7 rounded-full p-0.5 transition shrink-0 ${
                devMode ? 'bg-slate-900' : 'bg-slate-200'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white shadow-xs transition-transform ${
                  devMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        )}
      </section>

      {/* Developer Options (Hidden until unlocked) */}
      {devMode && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800">
            <FlaskConical className="w-4 h-4" />
            Developer Options
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-white border border-amber-200/80 p-3.5">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Demo / Offline Sandbox Mode
              </p>
              <p className="text-xs text-slate-500">
                Use pre-populated kitchen inventory without a live ERPNext server
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={demoMode}
              onClick={() => setDemoMode(!demoMode)}
              className={`w-12 h-7 rounded-full p-0.5 transition shrink-0 ${
                demoMode ? 'bg-amber-500' : 'bg-slate-200'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white shadow-xs transition-transform ${
                  demoMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {demoMode && (
            <button
              type="button"
              onClick={handleResetDemo}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-white border border-amber-200 text-amber-900 font-semibold py-2.5 text-xs active:bg-amber-50 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {resetFeedback ? 'Demo data reset!' : 'Reset Demo Data'}
            </button>
          )}

          {/* Recent API Request Logs */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Terminal className="w-3.5 h-3.5" />
                Recent API Logs ({apiLogs.length})
              </div>
              {apiLogs.length > 0 && (
                <button
                  type="button"
                  onClick={clearLogs}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>

            <div className="rounded-xl bg-slate-900 text-slate-100 p-3 max-h-56 overflow-y-auto font-mono text-[11px] space-y-2">
              {apiLogs.length === 0 ? (
                <p className="text-slate-400">No requests recorded yet.</p>
              ) : (
                apiLogs.map((log) => (
                  <div key={log.id} className="border-b border-slate-800 pb-1.5 last:border-none">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-amber-300">{log.method}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          log.ok
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-red-500/20 text-red-300'
                        }`}
                      >
                        {log.status || 'ERR'} · {log.durationMs}ms
                      </span>
                    </div>
                    <p className="text-slate-300 break-all mt-0.5">{log.url}</p>
                    {log.note && <p className="text-red-300 mt-0.5">{log.note}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {/* Version Badge (tap 5x to unlock Developer Mode) */}
      <div className="pt-2 text-center">
        <button
          type="button"
          onClick={handleVersionTap}
          className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 text-slate-500 px-3.5 py-1.5 text-xs font-medium select-none active:bg-slate-200 transition"
        >
          <span>mise v{APP_VERSION}</span>
          {!devMode && versionTaps >= 2 && versionTaps < 5 && (
            <span className="text-amber-600">({5 - versionTaps} more)</span>
          )}
        </button>
      </div>
    </div>
  );
}
