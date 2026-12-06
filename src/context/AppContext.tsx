import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  clearApiLogs,
  fetchStockItems,
  fetchTodayStockEntries,
  fetchWarehouses,
  getApiLogs,
  loginWithPassword,
  logoutSession,
  submitRestockEntry,
  submitWasteEntry,
  subscribeApiLogs,
  todayIsoDate,
  verifyApiToken,
  verifySession,
} from '../lib/erpnext';
import { buildDefaultChecklist, demoStore } from '../lib/demoStore';
import { storage } from '../lib/storage';
import type {
  ApiLogEntry,
  AppTab,
  AuthConfig,
  ChecklistItem,
  StockEntryRecord,
  StockItem,
  Warehouse,
  WasteReason,
} from '../types';

export interface QuickActionTarget {
  item: StockItem;
  nonce: number;
}

interface AppContextValue {
  booting: boolean;
  auth: AuthConfig | null;
  savedServerUrl: string;
  warehouses: Warehouse[];
  activeWarehouse: string;
  items: StockItem[];
  todayEntries: StockEntryRecord[];
  checklist: ChecklistItem[];
  loadingData: boolean;
  dataError: string | null;
  activeTab: AppTab;
  devMode: boolean;
  demoMode: boolean;
  apiLogs: ApiLogEntry[];
  quickTarget: QuickActionTarget | null;

  setActiveTab: (tab: AppTab) => void;
  openItemAction: (tab: 'waste' | 'restock', item: StockItem) => void;
  clearQuickTarget: () => void;

  signInWithPassword: (serverUrl: string, username: string, password: string) => Promise<Warehouse[]>;
  signInWithToken: (serverUrl: string, apiKey: string, apiSecret: string) => Promise<Warehouse[]>;
  selectWarehouse: (warehouse: string) => Promise<void>;
  refreshData: () => Promise<void>;
  signOut: () => Promise<void>;

  logWaste: (params: {
    item: StockItem;
    qty: number;
    uom: string;
    reason: WasteReason;
    note?: string;
  }) => Promise<StockEntryRecord>;

  logRestock: (params: {
    item: StockItem;
    qty: number;
    uom: string;
    note?: string;
  }) => Promise<StockEntryRecord>;

  toggleChecklistItem: (id: string) => Promise<void>;
  resetChecklist: () => Promise<void>;

  setDevMode: (enabled: boolean) => Promise<void>;
  setDemoMode: (enabled: boolean) => Promise<void>;
  resetDemoData: () => Promise<void>;
  clearLogs: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const APP_VERSION = '0.1.0';

export function AppProvider({ children }: { children: ReactNode }) {
  const [booting, setBooting] = useState(true);
  const [auth, setAuth] = useState<AuthConfig | null>(null);
  const [savedServerUrl, setSavedServerUrl] = useState('');
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [activeWarehouse, setActiveWarehouse] = useState('');
  const [items, setItems] = useState<StockItem[]>([]);
  const [todayEntries, setTodayEntries] = useState<StockEntryRecord[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(buildDefaultChecklist);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('stock');
  const [devMode, setDevModeState] = useState(false);
  const [demoMode, setDemoModeState] = useState(false);
  const [apiLogs, setApiLogs] = useState<ApiLogEntry[]>(() => getApiLogs());
  const [quickTarget, setQuickTarget] = useState<QuickActionTarget | null>(null);

  useEffect(() => {
    return subscribeApiLogs(() => {
      setApiLogs([...getApiLogs()]);
    });
  }, []);

  const loadWarehouseData = useCallback(
    async (warehouse: string, currentAuth: AuthConfig | null, isDemo: boolean) => {
      if (!warehouse) return;
      setLoadingData(true);
      setDataError(null);
      try {
        if (isDemo) {
          const [stockItems, entries] = await Promise.all([
            demoStore.getStockItems(warehouse),
            demoStore.getTodayEntries(warehouse),
          ]);
          setItems(stockItems);
          setTodayEntries(entries);
        } else if (currentAuth) {
          const [stockItems, entries] = await Promise.all([
            fetchStockItems(currentAuth, warehouse),
            fetchTodayStockEntries(currentAuth, warehouse),
          ]);
          setItems(stockItems);
          setTodayEntries(entries);
        }
      } catch (err) {
        setDataError(err instanceof Error ? err.message : 'Failed to load inventory.');
      } finally {
        setLoadingData(false);
      }
    },
    []
  );

  // Restore saved session, warehouse, preferences, and today's closing checklist on startup.
  useEffect(() => {
    let cancelled = false;
    async function boot() {
      try {
        const [url, savedAuth, savedWh, savedDev, savedDemo, savedChecklist] =
          await Promise.all([
            storage.getServerUrl(),
            storage.getAuth(),
            storage.getWarehouse(),
            storage.getDevMode(),
            storage.getDemoMode(),
            storage.getChecklist(todayIsoDate()),
          ]);

        if (cancelled) return;
        setSavedServerUrl(url);
        setDevModeState(savedDev);
        setDemoModeState(savedDemo);
        if (savedChecklist && savedChecklist.length > 0) {
          setChecklist(savedChecklist);
        }

        if (savedDemo) {
          const demoWhs = await demoStore.getWarehouses();
          if (cancelled) return;
          const wh =
            demoWhs.some((w) => w.name === savedWh) ? savedWh : demoWhs[0]?.name ?? '';
          setWarehouses(demoWhs);
          setActiveWarehouse(wh);
          await loadWarehouseData(wh, null, true);
        } else if (savedAuth) {
          try {
            const user = await verifySession(savedAuth);
            const verified: AuthConfig = { ...savedAuth, username: user || savedAuth.username };
            const whList = await fetchWarehouses(verified);
            if (cancelled) return;
            setAuth(verified);
            setWarehouses(whList);
            if (savedWh && whList.some((w) => w.name === savedWh)) {
              setActiveWarehouse(savedWh);
              await loadWarehouseData(savedWh, verified, false);
            }
          } catch {
            // Session expired or server unreachable; keep savedServerUrl and show login screen.
            await storage.setAuth(null);
          }
        }
      } finally {
        if (!cancelled) setBooting(false);
      }
    }
    boot();
    return () => {
      cancelled = true;
    };
  }, [loadWarehouseData]);

  const signInWithPassword = useCallback(
    async (serverUrl: string, username: string, password: string) => {
      const nextAuth = await loginWithPassword(serverUrl, username, password);
      await storage.setAuth(nextAuth);
      await storage.setDemoMode(false);
      setDemoModeState(false);
      setSavedServerUrl(nextAuth.serverUrl);
      setAuth(nextAuth);

      const whList = await fetchWarehouses(nextAuth);
      setWarehouses(whList);
      return whList;
    },
    []
  );

  const signInWithToken = useCallback(
    async (serverUrl: string, apiKey: string, apiSecret: string) => {
      const nextAuth = await verifyApiToken(serverUrl, apiKey, apiSecret);
      await storage.setAuth(nextAuth);
      await storage.setDemoMode(false);
      setDemoModeState(false);
      setSavedServerUrl(nextAuth.serverUrl);
      setAuth(nextAuth);

      const whList = await fetchWarehouses(nextAuth);
      setWarehouses(whList);
      return whList;
    },
    []
  );

  const selectWarehouse = useCallback(
    async (warehouse: string) => {
      setActiveWarehouse(warehouse);
      await storage.setWarehouse(warehouse);
      await loadWarehouseData(warehouse, auth, demoMode);
    },
    [auth, demoMode, loadWarehouseData]
  );

  const refreshData = useCallback(async () => {
    await loadWarehouseData(activeWarehouse, auth, demoMode);
  }, [activeWarehouse, auth, demoMode, loadWarehouseData]);

  const signOut = useCallback(async () => {
    if (auth && !demoMode) {
      await logoutSession(auth);
    }
    await storage.setAuth(null);
    await storage.setDemoMode(false);
    setAuth(null);
    setDemoModeState(false);
    setActiveWarehouse('');
    setWarehouses([]);
    setItems([]);
    setTodayEntries([]);
    setDataError(null);
    setActiveTab('stock');
  }, [auth, demoMode]);

  const logWaste = useCallback(
    async (params: {
      item: StockItem;
      qty: number;
      uom: string;
      reason: WasteReason;
      note?: string;
    }) => {
      if (!activeWarehouse) throw new Error('No active warehouse selected.');
      const company = warehouses.find((w) => w.name === activeWarehouse)?.company;
      const payload = {
        warehouse: activeWarehouse,
        company,
        item_code: params.item.item_code,
        item_name: params.item.item_name,
        qty: params.qty,
        uom: params.uom,
        reason: params.reason,
        note: params.note,
      };

      const entry = demoMode
        ? await demoStore.logWaste(payload)
        : await submitWasteEntry(auth!, payload);

      await loadWarehouseData(activeWarehouse, auth, demoMode);
      return entry;
    },
    [activeWarehouse, auth, demoMode, loadWarehouseData, warehouses]
  );

  const logRestock = useCallback(
    async (params: {
      item: StockItem;
      qty: number;
      uom: string;
      note?: string;
    }) => {
      if (!activeWarehouse) throw new Error('No active warehouse selected.');
      const company = warehouses.find((w) => w.name === activeWarehouse)?.company;
      const payload = {
        warehouse: activeWarehouse,
        company,
        item_code: params.item.item_code,
        item_name: params.item.item_name,
        qty: params.qty,
        uom: params.uom,
        note: params.note,
      };

      const entry = demoMode
        ? await demoStore.logRestock(payload)
        : await submitRestockEntry(auth!, payload);

      await loadWarehouseData(activeWarehouse, auth, demoMode);
      return entry;
    },
    [activeWarehouse, auth, demoMode, loadWarehouseData, warehouses]
  );

  const toggleChecklistItem = useCallback(async (id: string) => {
    setChecklist((prev) => {
      const next = prev.map((item) =>
        item.id === id
          ? {
              ...item,
              done: !item.done,
              completedAt: !item.done
                ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : undefined,
            }
          : item
      );
      void storage.setChecklist(todayIsoDate(), next);
      return next;
    });
  }, []);

  const resetChecklist = useCallback(async () => {
    const fresh = buildDefaultChecklist();
    setChecklist(fresh);
    await storage.setChecklist(todayIsoDate(), fresh);
  }, []);

  const setDevMode = useCallback(async (enabled: boolean) => {
    setDevModeState(enabled);
    await storage.setDevMode(enabled);
  }, []);

  const setDemoMode = useCallback(
    async (enabled: boolean) => {
      setDemoModeState(enabled);
      await storage.setDemoMode(enabled);

      if (enabled) {
        const demoWhs = await demoStore.getWarehouses();
        const defaultWh = demoWhs[0]?.name ?? '';
        setWarehouses(demoWhs);
        setActiveWarehouse(defaultWh);
        await storage.setWarehouse(defaultWh);
        await loadWarehouseData(defaultWh, null, true);
      } else {
        setItems([]);
        setTodayEntries([]);
        if (auth) {
          const whList = await fetchWarehouses(auth);
          setWarehouses(whList);
          const first = whList[0]?.name ?? '';
          setActiveWarehouse(first);
          if (first) await loadWarehouseData(first, auth, false);
        } else {
          setWarehouses([]);
          setActiveWarehouse('');
        }
      }
    },
    [auth, loadWarehouseData]
  );

  const resetDemoData = useCallback(async () => {
    await demoStore.reset();
    if (demoMode && activeWarehouse) {
      await loadWarehouseData(activeWarehouse, null, true);
    }
  }, [activeWarehouse, demoMode, loadWarehouseData]);

  const openItemAction = useCallback((tab: 'waste' | 'restock', item: StockItem) => {
    setQuickTarget({ item, nonce: Date.now() });
    setActiveTab(tab);
  }, []);

  const clearQuickTarget = useCallback(() => {
    setQuickTarget(null);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      booting,
      auth,
      savedServerUrl,
      warehouses,
      activeWarehouse,
      items,
      todayEntries,
      checklist,
      loadingData,
      dataError,
      activeTab,
      devMode,
      demoMode,
      apiLogs,
      quickTarget,
      setActiveTab,
      openItemAction,
      clearQuickTarget,
      signInWithPassword,
      signInWithToken,
      selectWarehouse,
      refreshData,
      signOut,
      logWaste,
      logRestock,
      toggleChecklistItem,
      resetChecklist,
      setDevMode,
      setDemoMode,
      resetDemoData,
      clearLogs: clearApiLogs,
    }),
    [
      booting,
      auth,
      savedServerUrl,
      warehouses,
      activeWarehouse,
      items,
      todayEntries,
      checklist,
      loadingData,
      dataError,
      activeTab,
      devMode,
      demoMode,
      apiLogs,
      quickTarget,
      openItemAction,
      clearQuickTarget,
      signInWithPassword,
      signInWithToken,
      selectWarehouse,
      refreshData,
      signOut,
      logWaste,
      logRestock,
      toggleChecklistItem,
      resetChecklist,
      setDevMode,
      setDemoMode,
      resetDemoData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
