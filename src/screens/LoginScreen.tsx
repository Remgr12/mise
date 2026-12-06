import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  KeyRound,
  Loader2,
  Server,
  Warehouse as WarehouseIcon,
} from 'lucide-react';
import { APP_VERSION, useApp } from '../context/AppContext';
import type { Warehouse } from '../types';

export function LoginScreen() {
  const {
    auth,
    savedServerUrl,
    warehouses,
    devMode,
    signInWithPassword,
    signInWithToken,
    selectWarehouse,
    setDevMode,
    setDemoMode,
    signOut,
  } = useApp();

  const [serverUrl, setServerUrl] = useState(savedServerUrl || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [useTokenAuth, setUseTokenAuth] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingWarehouses, setPendingWarehouses] = useState<Warehouse[] | null>(
    auth ? warehouses : null
  );
  const [versionTaps, setVersionTaps] = useState(0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!serverUrl.trim()) {
      setError('Enter your ERPNext server URL.');
      return;
    }

    setSubmitting(true);
    try {
      let whList: Warehouse[];
      if (useTokenAuth) {
        if (!apiKey.trim() || !apiSecret.trim()) {
          throw new Error('Enter both API Key and API Secret.');
        }
        whList = await signInWithToken(serverUrl, apiKey, apiSecret);
      } else {
        if (!username.trim() || !password) {
          throw new Error('Enter your username or email and password.');
        }
        whList = await signInWithPassword(serverUrl, username.trim(), password);
      }

      if (whList.length === 1) {
        await selectWarehouse(whList[0].name);
      } else {
        setPendingWarehouses(whList);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWarehousePick = async (warehouseName: string) => {
    setSubmitting(true);
    setError(null);
    try {
      await selectWarehouse(warehouseName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load warehouse.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVersionTap = async () => {
    const next = versionTaps + 1;
    setVersionTaps(next);
    if (next >= 5 && !devMode) {
      await setDevMode(true);
    }
  };

  const handleLaunchDemo = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await setDevMode(true);
      await setDemoMode(true);
    } finally {
      setSubmitting(false);
    }
  };

  // Step 2: Logged in, pick default warehouse
  if (auth && pendingWarehouses) {
    return (
      <div className="min-h-full bg-slate-50 flex flex-col justify-between pt-safe pb-safe px-5 py-8">
        <div className="max-w-md w-full mx-auto space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
              Signed in as {auth.username}
            </p>
            <h1 className="text-2xl font-bold text-slate-900">Choose your station</h1>
            <p className="text-sm text-slate-500">
              Pick the default warehouse for stock counts, waste, and restocking. You can switch
              anytime in Settings.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {pendingWarehouses.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center space-y-3">
              <p className="text-sm text-slate-600">
                No active warehouses were returned for this account. Check Warehouse read
                permissions in ERPNext.
              </p>
              <button
                type="button"
                onClick={signOut}
                className="w-full py-3 rounded-xl bg-slate-900 text-white font-semibold text-sm"
              >
                Back to Sign In
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingWarehouses.map((wh) => (
                <button
                  key={wh.name}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleWarehousePick(wh.name)}
                  className="w-full flex items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-4 py-4 text-left active:scale-[0.99] active:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                      <WarehouseIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {wh.warehouse_name || wh.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{wh.name}</p>
                    </div>
                  </div>
                  <Check className="w-5 h-5 text-slate-300 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="max-w-md w-full mx-auto pt-6 text-center">
          <button
            type="button"
            onClick={signOut}
            className="text-sm font-medium text-slate-500 hover:text-slate-700 py-2 px-4"
          >
            Use a different account
          </button>
        </div>
      </div>
    );
  }

  // Step 1: Staff Login Screen
  return (
    <div className="min-h-full bg-slate-50 flex flex-col justify-between pt-safe pb-safe px-5 py-8">
      <div className="max-w-md w-full mx-auto space-y-6 my-auto">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 text-white px-3.5 py-2">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="font-bold tracking-tight text-base">mise</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Sign in to ERPNext
          </h1>
          <p className="text-sm text-slate-500">
            Quick inventory, waste logging, and shift checks from your phone.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="server-url" className="block text-sm font-medium text-slate-700">
              ERPNext Server URL
            </label>
            <div className="relative">
              <Server className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="server-url"
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="https://erp.example.com"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {!useTokenAuth ? (
            <>
              <div className="space-y-1.5">
                <label htmlFor="username" className="block text-sm font-medium text-slate-700">
                  Username or Email
                </label>
                <input
                  id="username"
                  type="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="username"
                  placeholder="kitchen@example.com"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </>
          ) : (
            <div className="space-y-3 rounded-2xl bg-slate-100/80 border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <KeyRound className="w-3.5 h-3.5" />
                API Token Auth
              </div>
              <div className="space-y-1.5">
                <label htmlFor="api-key" className="block text-xs font-medium text-slate-700">
                  API Key
                </label>
                <input
                  id="api-key"
                  type="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="api_key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm font-mono text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="api-secret" className="block text-xs font-medium text-slate-700">
                  API Secret
                </label>
                <input
                  id="api-secret"
                  type="password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="api_secret"
                  value={apiSecret}
                  onChange={(e) => setApiSecret(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm font-mono text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 text-white font-semibold py-4 text-base active:scale-[0.99] disabled:opacity-60 transition"
          >
            {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
            {submitting ? 'Connecting…' : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => {
              setUseTokenAuth((v) => !v);
              setError(null);
            }}
            className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-500 hover:text-slate-700"
          >
            {useTokenAuth ? (
              <>
                <ChevronUp className="w-4 h-4" />
                Back to standard username & password
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                Advanced / API Token Login
              </>
            )}
          </button>
        </form>

        {devMode && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800">
              <FlaskConical className="w-4 h-4" />
              Developer Mode Unlocked
            </div>
            <p className="text-xs text-amber-900/80">
              No live ERPNext server? Launch the offline kitchen sandbox with sample stock,
              barcodes, and shift entries.
            </p>
            <button
              type="button"
              onClick={handleLaunchDemo}
              disabled={submitting}
              className="w-full rounded-xl bg-amber-500 text-slate-950 font-semibold py-3 text-sm active:scale-[0.99] transition"
            >
              Launch Demo / Offline Sandbox
            </button>
          </div>
        )}
      </div>

      <div className="max-w-md w-full mx-auto pt-6 text-center">
        <button
          type="button"
          onClick={handleVersionTap}
          className="text-xs text-slate-400 py-1.5 px-3 rounded-full select-none"
        >
          mise v{APP_VERSION}
          {!devMode && versionTaps >= 2 && versionTaps < 5
            ? ` (${5 - versionTaps} more for dev mode)`
            : ''}
        </button>
      </div>
    </div>
  );
}
