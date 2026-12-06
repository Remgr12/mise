import { recordApiLog, todayIsoDate } from './erpnext';
import { storage } from './storage';
import type {
  ChecklistItem,
  StockEntryRecord,
  StockItem,
  Warehouse,
  WasteReason,
} from '../types';

export interface DemoSnapshot {
  warehouses: Warehouse[];
  items: StockItem[];
  entries: StockEntryRecord[];
}

export const DEMO_WAREHOUSES: Warehouse[] = [
  { name: 'Truck Line - MK', warehouse_name: 'Truck Line', company: 'Mise Kitchen' },
  { name: 'Walk-In Cooler - MK', warehouse_name: 'Walk-In Cooler', company: 'Mise Kitchen' },
  { name: 'Dry Prep Pantry - MK', warehouse_name: 'Dry Prep Pantry', company: 'Mise Kitchen' },
];

export function buildDefaultChecklist(): ChecklistItem[] {
  return [
    {
      id: 'fridge-temp',
      label: 'Walk-in & line fridge temps logged',
      detail: 'Confirm reach-in <= 4°C (39°F) and freezer <= -18°C',
      done: false,
    },
    {
      id: 'waste-logged',
      label: 'All end-of-shift waste recorded',
      detail: 'Spoilage, expired prep, and line misfires submitted',
      done: false,
    },
    {
      id: 'low-stock-checked',
      label: 'Low-stock items flagged for morning order',
      detail: 'Review low-stock filter before closing shift',
      done: false,
    },
    {
      id: 'fifo-labels',
      label: 'Prep pans wrapped & date-labeled (FIFO)',
      detail: 'Check sauces, proteins, and cut produce',
      done: false,
    },
    {
      id: 'station-clean',
      label: 'Line sanitized & dry storage locked',
      detail: 'Prep surfaces, fryer off, gas valves closed',
      done: false,
    },
  ];
}

function seedDemoSnapshot(): DemoSnapshot {
  const today = todayIsoDate();

  const items: StockItem[] = [
    // Truck Line - MK
    {
      item_code: 'ING-BRIOCHE',
      item_name: 'Brioche Burger Buns',
      item_group: 'Bakery',
      stock_uom: 'Pack',
      actual_qty: 4,
      reorder_level: 8,
      barcodes: ['890100100101'],
      warehouse: 'Truck Line - MK',
    },
    {
      item_code: 'ING-BEEF-PATTY',
      item_name: 'Chuck Smash Patties (120g)',
      item_group: 'Proteins',
      stock_uom: 'Kg',
      actual_qty: 6.5,
      reorder_level: 10,
      barcodes: ['890100100102'],
      warehouse: 'Truck Line - MK',
    },
    {
      item_code: 'ING-CHEDDAR',
      item_name: 'Aged Cheddar Slices',
      item_group: 'Dairy',
      stock_uom: 'Pack',
      actual_qty: 11,
      reorder_level: 5,
      barcodes: ['890100100103'],
      warehouse: 'Truck Line - MK',
    },
    {
      item_code: 'ING-AVOCADO',
      item_name: 'Hass Avocados (Ripe)',
      item_group: 'Produce',
      stock_uom: 'Nos',
      actual_qty: 6,
      reorder_level: 15,
      barcodes: ['890100100104'],
      warehouse: 'Truck Line - MK',
    },
    {
      item_code: 'ING-PICKLES',
      item_name: 'House Dill Pickle Chips',
      item_group: 'Condiments',
      stock_uom: 'Jar',
      actual_qty: 7,
      reorder_level: 4,
      barcodes: ['890100100105'],
      warehouse: 'Truck Line - MK',
    },
    {
      item_code: 'ING-FRIES',
      item_name: 'Skin-On Shoestring Fries',
      item_group: 'Frozen',
      stock_uom: 'Kg',
      actual_qty: 14,
      reorder_level: 10,
      barcodes: ['890100100106'],
      warehouse: 'Truck Line - MK',
    },
    {
      item_code: 'ING-CILANTRO',
      item_name: 'Fresh Cilantro Bunches',
      item_group: 'Produce',
      stock_uom: 'Bunch',
      actual_qty: 2,
      reorder_level: 6,
      barcodes: ['890100100107'],
      warehouse: 'Truck Line - MK',
    },
    {
      item_code: 'ING-CHIPOTLE-MAYO',
      item_name: 'Smoked Chipotle Aioli',
      item_group: 'Sauces',
      stock_uom: 'Litre',
      actual_qty: 3.5,
      reorder_level: 3,
      barcodes: ['890100100108'],
      warehouse: 'Truck Line - MK',
    },
    {
      item_code: 'PKG-WRAP',
      item_name: 'Greaseproof Deli Paper',
      item_group: 'Packaging',
      stock_uom: 'Box',
      actual_qty: 1,
      reorder_level: 3,
      barcodes: ['890100100109'],
      warehouse: 'Truck Line - MK',
    },

    // Walk-In Cooler - MK
    {
      item_code: 'ING-CHICKEN-THIGH',
      item_name: 'Marinated Chicken Thighs',
      item_group: 'Proteins',
      stock_uom: 'Kg',
      actual_qty: 18,
      reorder_level: 12,
      barcodes: ['890100200201'],
      warehouse: 'Walk-In Cooler - MK',
    },
    {
      item_code: 'ING-LIME',
      item_name: 'Fresh Limes',
      item_group: 'Produce',
      stock_uom: 'Kg',
      actual_qty: 2.5,
      reorder_level: 5,
      barcodes: ['890100200202'],
      warehouse: 'Walk-In Cooler - MK',
    },
    {
      item_code: 'ING-CREMA',
      item_name: 'Mexican Table Crema',
      item_group: 'Dairy',
      stock_uom: 'Litre',
      actual_qty: 4,
      reorder_level: 4,
      barcodes: ['890100200203'],
      warehouse: 'Walk-In Cooler - MK',
    },

    // Dry Prep Pantry - MK
    {
      item_code: 'ING-TORTILLA',
      item_name: 'White Corn Tortillas (6")',
      item_group: 'Bakery',
      stock_uom: 'Pack',
      actual_qty: 9,
      reorder_level: 10,
      barcodes: ['890100300301'],
      warehouse: 'Dry Prep Pantry - MK',
    },
    {
      item_code: 'ING-CANOLA-OIL',
      item_name: 'High-Heat Canola Fryer Oil',
      item_group: 'Oils',
      stock_uom: 'Litre',
      actual_qty: 32,
      reorder_level: 20,
      barcodes: ['890100300302'],
      warehouse: 'Dry Prep Pantry - MK',
    },
  ];

  const entries: StockEntryRecord[] = [
    {
      name: 'DEMO-STE-0001',
      stock_entry_type: 'Material Receipt',
      posting_date: today,
      posting_time: '08:25:00',
      item_code: 'ING-FRIES',
      item_name: 'Skin-On Shoestring Fries',
      qty: 10,
      uom: 'Kg',
      warehouse: 'Truck Line - MK',
      remarks: '[Restock] Morning distributor drop',
    },
    {
      name: 'DEMO-STE-0002',
      stock_entry_type: 'Material Issue',
      posting_date: today,
      posting_time: '13:40:00',
      item_code: 'ING-AVOCADO',
      item_name: 'Hass Avocados (Ripe)',
      qty: 3,
      uom: 'Nos',
      warehouse: 'Truck Line - MK',
      reason: 'Spoilage',
      remarks: '[Waste: Spoilage] Bruised in bottom crate',
    },
  ];

  return { warehouses: DEMO_WAREHOUSES, items, entries };
}

let cachedSnapshot: DemoSnapshot | null = null;

async function ensureSnapshot(): Promise<DemoSnapshot> {
  if (cachedSnapshot) return cachedSnapshot;
  const saved = await storage.getDemoSnapshot<DemoSnapshot>();
  if (saved && Array.isArray(saved.items) && Array.isArray(saved.warehouses)) {
    cachedSnapshot = saved;
    return saved;
  }
  const fresh = seedDemoSnapshot();
  cachedSnapshot = fresh;
  await storage.setDemoSnapshot(fresh);
  return fresh;
}

export const demoStore = {
  async getWarehouses(): Promise<Warehouse[]> {
    const snap = await ensureSnapshot();
    recordApiLog({
      method: 'GET',
      url: '[demo] /api/resource/Warehouse',
      status: 200,
      durationMs: 12,
      ok: true,
    });
    return snap.warehouses;
  },

  async getStockItems(warehouse: string): Promise<StockItem[]> {
    const snap = await ensureSnapshot();
    recordApiLog({
      method: 'GET',
      url: `[demo] /api/resource/Bin?warehouse=${encodeURIComponent(warehouse)}`,
      status: 200,
      durationMs: 18,
      ok: true,
    });
    return snap.items.filter((i) => i.warehouse === warehouse);
  },

  async getTodayEntries(warehouse: string): Promise<StockEntryRecord[]> {
    const snap = await ensureSnapshot();
    const today = todayIsoDate();
    return snap.entries.filter(
      (e) => e.warehouse === warehouse && e.posting_date === today
    );
  },

  async logWaste(params: {
    warehouse: string;
    item_code: string;
    item_name: string;
    qty: number;
    uom: string;
    reason: WasteReason;
    note?: string;
  }): Promise<StockEntryRecord> {
    const snap = await ensureSnapshot();
    const item = snap.items.find(
      (i) => i.item_code === params.item_code && i.warehouse === params.warehouse
    );
    if (item) {
      item.actual_qty = Math.max(0, Number((item.actual_qty - params.qty).toFixed(3)));
    }

    const remarks = params.note?.trim()
      ? `[Waste: ${params.reason}] ${params.note.trim()}`
      : `[Waste: ${params.reason}]`;

    const entry: StockEntryRecord = {
      name: `DEMO-STE-${String(snap.entries.length + 1).padStart(4, '0')}`,
      stock_entry_type: 'Material Issue',
      posting_date: todayIsoDate(),
      posting_time: new Date().toTimeString().slice(0, 8),
      item_code: params.item_code,
      item_name: params.item_name,
      qty: params.qty,
      uom: params.uom,
      warehouse: params.warehouse,
      reason: params.reason,
      remarks,
    };

    snap.entries = [entry, ...snap.entries];
    await storage.setDemoSnapshot(snap);

    recordApiLog({
      method: 'POST',
      url: '[demo] /api/resource/Stock Entry (Material Issue)',
      status: 200,
      durationMs: 24,
      ok: true,
    });

    return entry;
  },

  async logRestock(params: {
    warehouse: string;
    item_code: string;
    item_name: string;
    qty: number;
    uom: string;
    note?: string;
  }): Promise<StockEntryRecord> {
    const snap = await ensureSnapshot();
    const item = snap.items.find(
      (i) => i.item_code === params.item_code && i.warehouse === params.warehouse
    );
    if (item) {
      item.actual_qty = Number((item.actual_qty + params.qty).toFixed(3));
    }

    const remarks = params.note?.trim()
      ? `[Restock] ${params.note.trim()}`
      : '[Restock]';

    const entry: StockEntryRecord = {
      name: `DEMO-STE-${String(snap.entries.length + 1).padStart(4, '0')}`,
      stock_entry_type: 'Material Receipt',
      posting_date: todayIsoDate(),
      posting_time: new Date().toTimeString().slice(0, 8),
      item_code: params.item_code,
      item_name: params.item_name,
      qty: params.qty,
      uom: params.uom,
      warehouse: params.warehouse,
      remarks,
    };

    snap.entries = [entry, ...snap.entries];
    await storage.setDemoSnapshot(snap);

    recordApiLog({
      method: 'POST',
      url: '[demo] /api/resource/Stock Entry (Material Receipt)',
      status: 200,
      durationMs: 21,
      ok: true,
    });

    return entry;
  },

  async reset(): Promise<DemoSnapshot> {
    const fresh = seedDemoSnapshot();
    cachedSnapshot = fresh;
    await storage.setDemoSnapshot(fresh);
    return fresh;
  },
};
