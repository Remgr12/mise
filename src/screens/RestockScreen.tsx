import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ScanBarcode,
  Search,
} from 'lucide-react';
import { BarcodeModal } from '../components/BarcodeModal';
import { useApp } from '../context/AppContext';
import { scanBarcodeNativeOrFallback } from '../lib/barcode';
import { filterStockItems, findItemByBarcode } from '../lib/stockFilter';
import type { StockItem } from '../types';

export function RestockScreen() {
  const { items, quickTarget, clearQuickTarget, logRestock } = useApp();

  const [query, setQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<StockItem | null>(null);
  const [qtyText, setQtyText] = useState('5');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<{
    name: string;
    item: string;
    qty: number;
    uom: string;
  } | null>(null);
  const [barcodeModalOpen, setBarcodeModalOpen] = useState(false);

  useEffect(() => {
    if (quickTarget) {
      setSelectedItem(quickTarget.item);
      setQtyText('5');
      setNote('');
      setError(null);
      setSubmittedRef(null);
      clearQuickTarget();
    }
  }, [quickTarget, clearQuickTarget]);

  const filtered = useMemo(() => filterStockItems(items, query, false), [items, query]);
  const parsedQty = Number(qtyText);
  const qtyValid = Number.isFinite(parsedQty) && parsedQty > 0;

  const adjustQty = (delta: number) => {
    const current = Number.isFinite(parsedQty) ? parsedQty : 0;
    const next = Math.max(0.1, Number((current + delta).toFixed(2)));
    setQtyText(String(next));
  };

  const handleBarcodeMatch = (code: string) => {
    const match = findItemByBarcode(items, code);
    if (match) {
      setSelectedItem(match);
      setQtyText('5');
      setError(null);
    } else {
      setQuery(code);
    }
  };

  const handleScan = async () => {
    const outcome = await scanBarcodeNativeOrFallback();
    if (outcome.status === 'scanned') {
      handleBarcodeMatch(outcome.code);
    } else if (outcome.status === 'fallback') {
      setBarcodeModalOpen(true);
    }
  };

  const handleSubmit = async () => {
    if (!selectedItem || !qtyValid) return;
    setSubmitting(true);
    setError(null);
    try {
      const entry = await logRestock({
        item: selectedItem,
        qty: parsedQty,
        uom: selectedItem.stock_uom,
        note,
      });
      setSubmittedRef({
        name: entry.name,
        item: selectedItem.item_name,
        qty: parsedQty,
        uom: selectedItem.stock_uom,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log restock.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetFlow = () => {
    setSelectedItem(null);
    setQuery('');
    setQtyText('5');
    setNote('');
    setError(null);
    setSubmittedRef(null);
  };

  if (submittedRef) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200 p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900">Stock Received</h2>
          <p className="text-sm text-slate-600">
            Added +{submittedRef.qty} {submittedRef.uom} of{' '}
            <span className="font-semibold text-slate-900">{submittedRef.item}</span>
          </p>
          <p className="text-xs font-mono text-slate-400">Stock Entry: {submittedRef.name}</p>
        </div>
        <button
          type="button"
          onClick={resetFlow}
          className="w-full rounded-xl bg-slate-900 text-white font-semibold py-3.5 text-sm active:scale-[0.99] transition"
        >
          Receive Another Item
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-lg font-bold text-slate-900">Quick Restock / Receiving</h1>
        <p className="text-xs text-slate-500">
          Log incoming deliveries or positive stock adjustments as a Material Receipt.
        </p>
      </div>

      {!selectedItem ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                placeholder="Search item to restock…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-3 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleScan}
              className="h-[46px] px-3.5 rounded-xl bg-slate-900 text-white flex items-center gap-1.5 text-sm font-semibold shrink-0"
            >
              <ScanBarcode className="w-4 h-4" />
              Scan
            </button>
          </div>

          <div className="space-y-2">
            {filtered.map((item) => (
              <button
                key={item.item_code}
                type="button"
                onClick={() => {
                  setSelectedItem(item);
                  setQtyText('5');
                  setError(null);
                }}
                className="w-full flex items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-4 py-3.5 text-left active:bg-slate-50 transition"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 text-sm truncate">{item.item_name}</p>
                  <p className="text-xs text-slate-500 font-mono">{item.item_code}</p>
                </div>
                <span className="text-xs font-semibold text-slate-600 shrink-0 tabular-nums">
                  {item.actual_qty} {item.stock_uom}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSelectedItem(null)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Change item
          </button>

          <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-mono">{selectedItem.item_code}</p>
              <p className="text-base font-bold text-slate-900 truncate">
                {selectedItem.item_name}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-slate-400">Current</p>
              <p className="text-sm font-bold text-slate-800 tabular-nums">
                {selectedItem.actual_qty} {selectedItem.stock_uom}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-4">
            <label className="block text-sm font-semibold text-slate-800">
              Quantity received ({selectedItem.stock_uom})
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => adjustQty(-1)}
                aria-label="Decrease quantity"
                className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-900 flex items-center justify-center active:bg-slate-200 shrink-0"
              >
                <Minus className="w-5 h-5" />
              </button>

              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={qtyText}
                onChange={(e) => setQtyText(e.target.value)}
                className="w-full text-center text-3xl font-bold text-slate-900 tabular-nums border-b-2 border-slate-200 focus:border-slate-900 focus:outline-none py-2"
              />

              <button
                type="button"
                onClick={() => adjustQty(1)}
                aria-label="Increase quantity"
                className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-900 flex items-center justify-center active:bg-slate-200 shrink-0"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[1, 5, 10, 20].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQtyText(String(preset))}
                  className="py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold active:bg-slate-200"
                >
                  +{preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="restock-note" className="block text-xs font-semibold text-slate-700">
              Supplier or delivery note (optional)
            </label>
            <input
              id="restock-note"
              type="text"
              placeholder="e.g. Morning bakery drop, invoice #482"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={!qtyValid || submitting}
            onClick={handleSubmit}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 text-white font-semibold py-4 text-base disabled:opacity-40 active:scale-[0.99] transition"
          >
            {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
            {submitting ? 'Submitting…' : `Receive +${qtyValid ? parsedQty : 0} ${selectedItem.stock_uom}`}
          </button>
        </div>
      )}

      <BarcodeModal
        open={barcodeModalOpen}
        onClose={() => setBarcodeModalOpen(false)}
        onSubmit={handleBarcodeMatch}
        sampleItems={items}
      />
    </div>
  );
}
