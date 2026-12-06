import type { StockItem } from '../types';

export function isLowStock(item: StockItem): boolean {
  return item.reorder_level > 0 && item.actual_qty <= item.reorder_level;
}

export function filterStockItems(
  items: StockItem[],
  query: string,
  lowStockOnly: boolean
): StockItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (lowStockOnly && !isLowStock(item)) return false;
    if (!q) return true;
    if (item.item_name.toLowerCase().includes(q)) return true;
    if (item.item_code.toLowerCase().includes(q)) return true;
    if (item.item_group.toLowerCase().includes(q)) return true;
    return item.barcodes.some((b) => b.toLowerCase().includes(q));
  });
}

export function findItemByBarcode(items: StockItem[], code: string): StockItem | undefined {
  const normalized = code.trim().toLowerCase();
  if (!normalized) return undefined;
  return items.find(
    (item) =>
      item.item_code.toLowerCase() === normalized ||
      item.barcodes.some((b) => b.toLowerCase() === normalized)
  );
}
