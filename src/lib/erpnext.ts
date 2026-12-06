import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type {
  ApiLogEntry,
  AuthConfig,
  StockEntryKind,
  StockEntryRecord,
  StockItem,
  Warehouse,
  WasteReason,
} from '../types';

const MAX_LOGS = 40;
let apiLogs: ApiLogEntry[] = [];
const logListeners = new Set<() => void>();

export function getApiLogs(): ApiLogEntry[] {
  return apiLogs;
}

export function clearApiLogs(): void {
  apiLogs = [];
  logListeners.forEach((fn) => fn());
}

export function subscribeApiLogs(listener: () => void): () => void {
  logListeners.add(listener);
  return () => logListeners.delete(listener);
}

export function recordApiLog(entry: Omit<ApiLogEntry, 'id' | 'timestamp'>): void {
  const next: ApiLogEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  apiLogs = [next, ...apiLogs].slice(0, MAX_LOGS);
  logListeners.forEach((fn) => fn());
}

export function normalizeServerUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function authHeaders(auth?: AuthConfig | null): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (auth?.method === 'token' && auth.apiKey && auth.apiSecret) {
    headers.Authorization = `token ${auth.apiKey}:${auth.apiSecret}`;
  }
  return headers;
}

function extractFrappeError(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const obj = payload as Record<string, unknown>;

  // Frappe wraps validation errors in a JSON-encoded string array under _server_messages.
  if (typeof obj._server_messages === 'string') {
    try {
      const parsed = JSON.parse(obj._server_messages) as string[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const inner = JSON.parse(parsed[0]) as { message?: string };
        if (inner.message) {
          return inner.message.replace(/<[^>]+>/g, '').trim();
        }
      }
    } catch {
      // Fall through to other error fields.
    }
  }

  if (typeof obj.message === 'string' && obj.message.trim()) {
    return obj.message.trim();
  }
  if (typeof obj.exc_type === 'string') {
    return `${obj.exc_type}: ${fallback}`;
  }
  return fallback;
}

interface RequestOptions {
  method: 'GET' | 'POST' | 'PUT';
  path: string;
  serverUrl: string;
  auth?: AuthConfig | null;
  params?: Record<string, string>;
  body?: unknown;
}

async function request<T>(opts: RequestOptions): Promise<T> {
  const base = normalizeServerUrl(opts.serverUrl);
  if (!base) {
    throw new Error('Server URL is required.');
  }

  const query = opts.params
    ? `?${new URLSearchParams(opts.params).toString()}`
    : '';
  const url = `${base}${opts.path}${query}`;
  const headers = authHeaders(opts.auth);
  if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const started = performance.now();

  try {
    let status = 0;
    let data: unknown;

    if (Capacitor.isNativePlatform()) {
      // Native HTTP bypasses WebView CORS and shares cookies via CapacitorCookies.
      const res = await CapacitorHttp.request({
        url,
        method: opts.method,
        headers,
        data: opts.body,
        webFetchExtra: { credentials: 'include' },
      });
      status = res.status;
      data = res.data;
    } else {
      const res = await fetch(url, {
        method: opts.method,
        headers,
        credentials: opts.auth?.method === 'token' ? 'omit' : 'include',
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      });
      status = res.status;
      const text = await res.text();
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = text;
      }
    }

    const ok = status >= 200 && status < 300;
    recordApiLog({
      method: opts.method,
      url: `${opts.path}${query}`,
      status,
      durationMs: Math.round(performance.now() - started),
      ok,
      note: ok ? undefined : extractFrappeError(data, `HTTP ${status}`),
    });

    if (!ok) {
      throw new Error(extractFrappeError(data, `Request failed (${status})`));
    }

    return data as T;
  } catch (err) {
    const durationMs = Math.round(performance.now() - started);
    if (err instanceof TypeError) {
      recordApiLog({
        method: opts.method,
        url: `${opts.path}${query}`,
        status: 0,
        durationMs,
        ok: false,
        note: 'Network or CORS error',
      });
      throw new Error(
        'Cannot reach ERPNext server. Check the URL, network connection, or CORS settings.'
      );
    }
    throw err;
  }
}

export async function loginWithPassword(
  serverUrl: string,
  usr: string,
  pwd: string
): Promise<AuthConfig> {
  const base = normalizeServerUrl(serverUrl);
  await request({
    method: 'POST',
    serverUrl: base,
    path: '/api/method/login',
    body: { usr, pwd },
  });

  const userRes = await request<{ message: string }>({
    method: 'GET',
    serverUrl: base,
    path: '/api/method/frappe.auth.get_logged_user',
  });

  return {
    serverUrl: base,
    method: 'session',
    username: userRes.message || usr,
  };
}

export async function verifyApiToken(
  serverUrl: string,
  apiKey: string,
  apiSecret: string
): Promise<AuthConfig> {
  const base = normalizeServerUrl(serverUrl);
  const candidate: AuthConfig = {
    serverUrl: base,
    method: 'token',
    username: '',
    apiKey: apiKey.trim(),
    apiSecret: apiSecret.trim(),
  };

  const userRes = await request<{ message: string }>({
    method: 'GET',
    serverUrl: base,
    auth: candidate,
    path: '/api/method/frappe.auth.get_logged_user',
  });

  return {
    ...candidate,
    username: userRes.message || 'API User',
  };
}

export async function verifySession(auth: AuthConfig): Promise<string> {
  const res = await request<{ message: string }>({
    method: 'GET',
    serverUrl: auth.serverUrl,
    auth,
    path: '/api/method/frappe.auth.get_logged_user',
  });
  return res.message;
}

export async function logoutSession(auth: AuthConfig): Promise<void> {
  if (auth.method === 'token') return;
  try {
    await request({
      method: 'POST',
      serverUrl: auth.serverUrl,
      auth,
      path: '/api/method/logout',
    });
  } catch {
    // Clearing local session still logs the user out of the app.
  }
}

export async function fetchWarehouses(auth: AuthConfig): Promise<Warehouse[]> {
  const res = await request<{ data: Warehouse[] }>({
    method: 'GET',
    serverUrl: auth.serverUrl,
    auth,
    path: '/api/resource/Warehouse',
    params: {
      fields: JSON.stringify(['name', 'warehouse_name', 'company']),
      filters: JSON.stringify([
        ['is_group', '=', 0],
        ['disabled', '=', 0],
      ]),
      limit_page_length: '100',
      order_by: 'name asc',
    },
  });
  return res.data ?? [];
}

interface ErpBin {
  item_code: string;
  warehouse: string;
  actual_qty: number;
  stock_uom?: string;
}

interface ErpItem {
  name: string;
  item_code?: string;
  item_name: string;
  item_group?: string;
  stock_uom?: string;
  safety_stock?: number;
}

interface ErpBarcodeRow {
  parent: string;
  barcode: string;
}

interface ErpReorderRow {
  parent: string;
  warehouse: string;
  warehouse_reorder_level: number;
}

export async function fetchStockItems(
  auth: AuthConfig,
  warehouse: string
): Promise<StockItem[]> {
  const [binsRes, itemsRes] = await Promise.all([
    request<{ data: ErpBin[] }>({
      method: 'GET',
      serverUrl: auth.serverUrl,
      auth,
      path: '/api/resource/Bin',
      params: {
        fields: JSON.stringify(['item_code', 'warehouse', 'actual_qty', 'stock_uom']),
        filters: JSON.stringify([['warehouse', '=', warehouse]]),
        limit_page_length: '500',
      },
    }),
    request<{ data: ErpItem[] }>({
      method: 'GET',
      serverUrl: auth.serverUrl,
      auth,
      path: '/api/resource/Item',
      params: {
        fields: JSON.stringify([
          'name',
          'item_code',
          'item_name',
          'item_group',
          'stock_uom',
          'safety_stock',
        ]),
        filters: JSON.stringify([
          ['disabled', '=', 0],
          ['is_stock_item', '=', 1],
        ]),
        limit_page_length: '500',
        order_by: 'item_name asc',
      },
    }),
  ]);

  // Child doctypes (Item Barcode, Item Reorder) may be restricted for some staff roles;
  // load them best-effort so stock view still works without extra permissions.
  const [barcodesMap, reorderMap] = await Promise.all([
    request<{ data: ErpBarcodeRow[] }>({
      method: 'GET',
      serverUrl: auth.serverUrl,
      auth,
      path: '/api/resource/Item Barcode',
      params: {
        fields: JSON.stringify(['parent', 'barcode']),
        limit_page_length: '1000',
      },
    })
      .then((res) => {
        const map = new Map<string, string[]>();
        for (const row of res.data ?? []) {
          const list = map.get(row.parent) ?? [];
          if (row.barcode) list.push(row.barcode);
          map.set(row.parent, list);
        }
        return map;
      })
      .catch(() => new Map<string, string[]>()),
    request<{ data: ErpReorderRow[] }>({
      method: 'GET',
      serverUrl: auth.serverUrl,
      auth,
      path: '/api/resource/Item Reorder',
      params: {
        fields: JSON.stringify(['parent', 'warehouse', 'warehouse_reorder_level']),
        filters: JSON.stringify([['warehouse', '=', warehouse]]),
        limit_page_length: '500',
      },
    })
      .then((res) => {
        const map = new Map<string, number>();
        for (const row of res.data ?? []) {
          map.set(row.parent, Number(row.warehouse_reorder_level) || 0);
        }
        return map;
      })
      .catch(() => new Map<string, number>()),
  ]);

  const binByCode = new Map<string, ErpBin>();
  for (const bin of binsRes.data ?? []) {
    binByCode.set(bin.item_code, bin);
  }

  const items: StockItem[] = (itemsRes.data ?? []).map((item) => {
    const code = item.item_code || item.name;
    const bin = binByCode.get(code);
    const reorderLevel = reorderMap.get(code) ?? Number(item.safety_stock ?? 0);
    return {
      item_code: code,
      item_name: item.item_name || code,
      item_group: item.item_group || 'Inventory',
      stock_uom: bin?.stock_uom || item.stock_uom || 'Nos',
      actual_qty: Number(bin?.actual_qty ?? 0),
      reorder_level: reorderLevel,
      barcodes: barcodesMap.get(code) ?? [],
      warehouse,
    };
  });

  // Include any Bin items that weren't in the Item page (e.g. >500 items).
  const seen = new Set(items.map((i) => i.item_code));
  for (const bin of binsRes.data ?? []) {
    if (seen.has(bin.item_code)) continue;
    items.push({
      item_code: bin.item_code,
      item_name: bin.item_code,
      item_group: 'Inventory',
      stock_uom: bin.stock_uom || 'Nos',
      actual_qty: Number(bin.actual_qty ?? 0),
      reorder_level: reorderMap.get(bin.item_code) ?? 0,
      barcodes: barcodesMap.get(bin.item_code) ?? [],
      warehouse,
    });
  }

  return items;
}

export interface SubmitWastePayload {
  warehouse: string;
  company?: string;
  item_code: string;
  item_name: string;
  qty: number;
  uom: string;
  reason: WasteReason;
  note?: string;
}

export async function submitWasteEntry(
  auth: AuthConfig,
  payload: SubmitWastePayload
): Promise<StockEntryRecord> {
  const remarks = payload.note?.trim()
    ? `[Waste: ${payload.reason}] ${payload.note.trim()}`
    : `[Waste: ${payload.reason}]`;

  const body: Record<string, unknown> = {
    stock_entry_type: 'Material Issue',
    docstatus: 1,
    from_warehouse: payload.warehouse,
    remarks,
    items: [
      {
        item_code: payload.item_code,
        qty: payload.qty,
        uom: payload.uom,
        s_warehouse: payload.warehouse,
      },
    ],
  };
  if (payload.company) body.company = payload.company;

  const res = await request<{ data: { name: string; posting_date: string; posting_time: string } }>({
    method: 'POST',
    serverUrl: auth.serverUrl,
    auth,
    path: '/api/resource/Stock Entry',
    body,
  });

  return {
    name: res.data.name,
    stock_entry_type: 'Material Issue',
    posting_date: res.data.posting_date || todayIsoDate(),
    posting_time: res.data.posting_time || new Date().toTimeString().slice(0, 8),
    item_code: payload.item_code,
    item_name: payload.item_name,
    qty: payload.qty,
    uom: payload.uom,
    warehouse: payload.warehouse,
    reason: payload.reason,
    remarks,
  };
}

export interface SubmitRestockPayload {
  warehouse: string;
  company?: string;
  item_code: string;
  item_name: string;
  qty: number;
  uom: string;
  note?: string;
}

export async function submitRestockEntry(
  auth: AuthConfig,
  payload: SubmitRestockPayload
): Promise<StockEntryRecord> {
  const remarks = payload.note?.trim()
    ? `[Restock] ${payload.note.trim()}`
    : '[Restock]';

  // allow_zero_valuation_rate prevents ERPNext from rejecting quick receiving
  // when an item does not have a pre-configured valuation rate.
  const body: Record<string, unknown> = {
    stock_entry_type: 'Material Receipt',
    docstatus: 1,
    to_warehouse: payload.warehouse,
    remarks,
    items: [
      {
        item_code: payload.item_code,
        qty: payload.qty,
        uom: payload.uom,
        t_warehouse: payload.warehouse,
        allow_zero_valuation_rate: 1,
      },
    ],
  };
  if (payload.company) body.company = payload.company;

  const res = await request<{ data: { name: string; posting_date: string; posting_time: string } }>({
    method: 'POST',
    serverUrl: auth.serverUrl,
    auth,
    path: '/api/resource/Stock Entry',
    body,
  });

  return {
    name: res.data.name,
    stock_entry_type: 'Material Receipt',
    posting_date: res.data.posting_date || todayIsoDate(),
    posting_time: res.data.posting_time || new Date().toTimeString().slice(0, 8),
    item_code: payload.item_code,
    item_name: payload.item_name,
    qty: payload.qty,
    uom: payload.uom,
    warehouse: payload.warehouse,
    remarks,
  };
}

interface ErpStockEntryListRow {
  name: string;
  stock_entry_type: string;
  posting_date: string;
  posting_time: string;
  from_warehouse?: string;
  to_warehouse?: string;
  remarks?: string;
}

interface ErpStockEntryDetail extends ErpStockEntryListRow {
  items?: Array<{
    item_code: string;
    item_name?: string;
    qty: number;
    uom?: string;
    stock_uom?: string;
    s_warehouse?: string;
    t_warehouse?: string;
  }>;
}

function parseReasonFromRemarks(remarks?: string): WasteReason | undefined {
  if (!remarks) return undefined;
  const match = remarks.match(/\[Waste:\s*(Spoilage|Over-prep|Damaged|Expired)\]/i);
  if (!match) return undefined;
  const normalized = match[1].toLowerCase();
  if (normalized === 'spoilage') return 'Spoilage';
  if (normalized === 'over-prep') return 'Over-prep';
  if (normalized === 'damaged') return 'Damaged';
  if (normalized === 'expired') return 'Expired';
  return undefined;
}

export async function fetchTodayStockEntries(
  auth: AuthConfig,
  warehouse: string
): Promise<StockEntryRecord[]> {
  const today = todayIsoDate();
  const listRes = await request<{ data: ErpStockEntryListRow[] }>({
    method: 'GET',
    serverUrl: auth.serverUrl,
    auth,
    path: '/api/resource/Stock Entry',
    params: {
      fields: JSON.stringify([
        'name',
        'stock_entry_type',
        'posting_date',
        'posting_time',
        'from_warehouse',
        'to_warehouse',
        'remarks',
      ]),
      filters: JSON.stringify([
        ['posting_date', '=', today],
        ['docstatus', '=', 1],
        ['stock_entry_type', 'in', ['Material Issue', 'Material Receipt']],
      ]),
      order_by: 'creation desc',
      limit_page_length: '30',
    },
  });

  const matching = (listRes.data ?? []).filter(
    (entry) =>
      entry.from_warehouse === warehouse ||
      entry.to_warehouse === warehouse ||
      (!entry.from_warehouse && !entry.to_warehouse)
  );

  // Fetch item rows for recent entries (cap at 15 to keep mobile load snappy).
  const details = await Promise.all(
    matching.slice(0, 15).map((row) =>
      request<{ data: ErpStockEntryDetail }>({
        method: 'GET',
        serverUrl: auth.serverUrl,
        auth,
        path: `/api/resource/Stock Entry/${encodeURIComponent(row.name)}`,
      })
        .then((res) => res.data)
        .catch(() => null)
    )
  );

  const records: StockEntryRecord[] = [];
  for (const doc of details) {
    if (!doc) continue;
    const type = doc.stock_entry_type as StockEntryKind;
    const rows = doc.items ?? [];
    for (const item of rows) {
      const rowWarehouse = item.s_warehouse || item.t_warehouse || doc.from_warehouse || doc.to_warehouse || warehouse;
      if (rowWarehouse !== warehouse) continue;
      records.push({
        name: doc.name,
        stock_entry_type: type,
        posting_date: doc.posting_date,
        posting_time: doc.posting_time,
        item_code: item.item_code,
        item_name: item.item_name || item.item_code,
        qty: Number(item.qty ?? 0),
        uom: item.uom || item.stock_uom || 'Nos',
        warehouse: rowWarehouse,
        reason: parseReasonFromRemarks(doc.remarks),
        remarks: doc.remarks,
      });
    }
  }

  return records;
}
