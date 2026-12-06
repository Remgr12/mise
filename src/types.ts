export type AuthMethod = 'session' | 'token';

export interface AuthConfig {
  serverUrl: string;
  method: AuthMethod;
  username: string;
  apiKey?: string;
  apiSecret?: string;
}

export interface Warehouse {
  name: string;
  warehouse_name?: string;
  company?: string;
}

export interface StockItem {
  item_code: string;
  item_name: string;
  item_group: string;
  stock_uom: string;
  actual_qty: number;
  reorder_level: number;
  barcodes: string[];
  warehouse: string;
}

export type WasteReason = 'Spoilage' | 'Over-prep' | 'Damaged' | 'Expired';

export const WASTE_REASONS: WasteReason[] = [
  'Spoilage',
  'Over-prep',
  'Damaged',
  'Expired',
];

export type StockEntryKind = 'Material Issue' | 'Material Receipt';

export interface StockEntryRecord {
  name: string;
  stock_entry_type: StockEntryKind;
  posting_date: string;
  posting_time: string;
  item_code: string;
  item_name: string;
  qty: number;
  uom: string;
  warehouse: string;
  reason?: WasteReason;
  remarks?: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  detail: string;
  done: boolean;
  completedAt?: string;
}

export interface ApiLogEntry {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  status: number;
  durationMs: number;
  ok: boolean;
  note?: string;
}

export type AppTab = 'stock' | 'waste' | 'restock' | 'shift' | 'settings';
