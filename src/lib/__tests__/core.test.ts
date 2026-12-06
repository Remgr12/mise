import { describe, expect, it } from 'vitest';
import { normalizeServerUrl } from '../erpnext';
import { filterStockItems, findItemByBarcode, isLowStock } from '../stockFilter';
import type { StockItem } from '../../types';

const SAMPLE_ITEMS: StockItem[] = [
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
    item_code: 'ING-SALT',
    item_name: 'Kosher Salt',
    item_group: 'Dry',
    stock_uom: 'Kg',
    actual_qty: 0,
    reorder_level: 0,
    barcodes: [],
    warehouse: 'Truck Line - MK',
  },
];

describe('normalizeServerUrl', () => {
  it('prepends https when scheme is missing and strips trailing slashes', () => {
    expect(normalizeServerUrl('erp.example.com/')).toBe('https://erp.example.com');
    expect(normalizeServerUrl('  http://localhost:8000///  ')).toBe('http://localhost:8000');
    expect(normalizeServerUrl('')).toBe('');
  });
});

describe('stockFilter', () => {
  it('flags items at or below positive reorder levels as low stock', () => {
    expect(isLowStock(SAMPLE_ITEMS[0])).toBe(true);
    expect(isLowStock(SAMPLE_ITEMS[1])).toBe(false);
    expect(isLowStock(SAMPLE_ITEMS[2])).toBe(false);
  });

  it('filters by query across name, item_code, group, and barcode', () => {
    expect(filterStockItems(SAMPLE_ITEMS, 'brioche', false)).toHaveLength(1);
    expect(filterStockItems(SAMPLE_ITEMS, '890100100103', false)[0].item_code).toBe('ING-CHEDDAR');
    expect(filterStockItems(SAMPLE_ITEMS, '', true).map((i) => i.item_code)).toEqual([
      'ING-BRIOCHE',
    ]);
  });

  it('matches exact barcode or item code case-insensitively', () => {
    expect(findItemByBarcode(SAMPLE_ITEMS, '890100100101')?.item_code).toBe('ING-BRIOCHE');
    expect(findItemByBarcode(SAMPLE_ITEMS, 'ing-cheddar')?.item_code).toBe('ING-CHEDDAR');
    expect(findItemByBarcode(SAMPLE_ITEMS, '000000000')).toBeUndefined();
  });
});
