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
import { WASTE_REASONS, type StockItem, type WasteReason } from '../types';

type WasteStep = 1 | 2 | 3;

const REASON_HINTS: Record<WasteReason, string> = {
  Spoilage: 'Wilted, bruised, or off temp',
  'Over-prep': 'Unused end-of-shift batch',
  Damaged: 'Dropped, torn, or contaminated',
  Expired: 'Past FIFO / use-by date',
};

export function WasteScreen() {
  const { items, quickTarget, clearQuickTarget, logWaste } = useApp();

  const [step, setStep] = useState<WasteStep>(1);
  const [query, setQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<StockItem | null>(null);
  const [qtyText, setQtyText] = useState('1');
  const [reason, setReason] = useState<WasteReason | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<{
    name: string;
    item: string;
    qty: number;
    uom: string;
    reason: WasteReason;
  } | null>(null);
  const [barcodeModalOpen, setBarcodeModalOpen] = useState(false);

  // Jump straight to quantity entry when opened from a Stock card.
  useEffect(() => {
    if (quickTarget) {
      setSelectedItem(quickTarget.item);
      setQtyText('1');
      setReason(null);
      setNote('');
      setError(null);
      setSubmittedRef(null);
      setStep(2);
      clearQuickTarget();
    }
  }, [quickTarget, clearQuickTarget]);

  const filtered = useMemo(() => filterStockItems(items, query, false), [items, query]);
  const parsedQty = Number(qtyText);
  const qtyValid = Number.isFinite(parsedQty) && parsedQty > 0;

  const adjustQty = (delta: number) => {
    const current = Number.isFinite(parsedQty) ? parsedQty : 0;
    const next = Math.max(0.5, Number((current + delta).toFixed(2)));
    setQtyText(String(next));
  };

  const pickItem = (item: StockItem) => {
    setSelectedItem(item);
    setQtyText('1');
    setError(null);
    setStep(2);
  };

  const handleBarcodeMatch = (code: string) => {
    const match = findItemByBarcode(items, code);
    if (match) {
      pickItem(match);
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
    if (!selectedItem || !qtyValid || !reason) return;
    setSubmitting(true);
    setError(null);
    try {
      const entry = await logWaste({
        item: selectedItem,
        qty: parsedQty,
        uom: selectedItem.stock_uom,
        reason,
        note,
      });
      setSubmittedRef({
        name: entry.name,
        item: selectedItem.item_name,
        qty: parsedQty,
        uom: selectedItem.stock_uom,
        reason,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log waste.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetFlow = () => {
    setStep(1);
    setQuery('');
    setSelectedItem(null);
    setQtyText('1');
    setReason(null);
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
          <h2 className="text-lg font-bold text-slate-900">Waste Logged</h2>
          <p className="text-sm text-slate-600">
            {submittedRef.qty} {submittedRef.uom} of{' '}
            <span className="font-semibold text-slate-900">{submittedRef.item}</span> (
            {submittedRef.reason})
          </p>
          <p className="text-xs font-mono text-slate-400">Stock Entry: {submittedRef.name}</p>
        </div>
        <button
          type="button"
          onClick={resetFlow}
          className="w-full rounded-xl bg-slate-900 text-white font-semibold py-3.5 text-sm active:scale-[0.99] transition"
        >
          Log More Waste
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Step Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-slate-900">Log Waste & Spoilage</h1>
          <span className="text-xs font-semibold text-slate-500">Step {step} of 3</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 rounded-full transition ${
                n <= step ? 'bg-rose-500' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Step 1: Pick Item */}
      {step === 1 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                placeholder="Find item to log waste…"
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
                onClick={() => pickItem(item)}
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
      )}

      {/* Step 2: Quantity */}
      {step === 2 && selectedItem && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setStep(1)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Change item
          </button>

          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <p className="text-xs text-slate-500 font-mono">{selectedItem.item_code}</p>
            <p className="text-base font-bold text-slate-900">{selectedItem.item_name}</p>
            <p className="text-xs text-slate-500 mt-1">
              On hand: {selectedItem.actual_qty} {selectedItem.stock_uom}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-4">
            <label className="block text-sm font-semibold text-slate-800">
              Quantity wasted ({selectedItem.stock_uom})
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => adjustQty(-0.5)}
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
                onClick={() => adjustQty(0.5)}
                aria-label="Increase quantity"
                className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-900 flex items-center justify-center active:bg-slate-200 shrink-0"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[0.5, 1, 2, 5].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQtyText(String(preset))}
                  className="py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold active:bg-slate-200"
                >
                  {preset} {selectedItem.stock_uom}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={!qtyValid}
            onClick={() => setStep(3)}
            className="w-full rounded-xl bg-slate-900 text-white font-semibold py-4 text-base disabled:opacity-40 active:scale-[0.99] transition"
          >
            Next: Pick Reason
          </button>
        </div>
      )}

      {/* Step 3: Reason & Note */}
      {step === 3 && selectedItem && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setStep(2)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Edit quantity ({parsedQty} {selectedItem.stock_uom} {selectedItem.item_name})
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            {WASTE_REASONS.map((r) => {
              const selected = reason === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={`rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
                    selected
                      ? 'border-rose-500 bg-rose-50 ring-1 ring-rose-500'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <p
                    className={`font-bold text-sm ${
                      selected ? 'text-rose-700' : 'text-slate-900'
                    }`}
                  >
                    {r}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    {REASON_HINTS[r]}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="waste-note" className="block text-xs font-semibold text-slate-700">
              Short note (optional)
            </label>
            <input
              id="waste-note"
              type="text"
              placeholder="e.g. Bottom crate bruised on delivery"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={!reason || submitting}
            onClick={handleSubmit}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-600 text-white font-semibold py-4 text-base disabled:opacity-40 active:scale-[0.99] transition"
          >
            {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
            {submitting ? 'Submitting…' : 'Submit Waste Entry'}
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
