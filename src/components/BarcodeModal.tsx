import { useEffect, useState, type FormEvent } from 'react';
import { ScanBarcode, X } from 'lucide-react';
import type { StockItem } from '../types';

interface BarcodeModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (code: string) => void;
  sampleItems?: StockItem[];
}

export function BarcodeModal({
  open,
  onClose,
  onSubmit,
  sampleItems = [],
}: BarcodeModalProps) {
  const [code, setCode] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setCode('');
    onClose();
  };

  const quickBarcodes = sampleItems.filter((i) => i.barcodes.length > 0).slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Manual barcode entry"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 pb-safe space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScanBarcode className="w-5 h-5 text-slate-900" />
            <h2 className="font-bold text-slate-900 text-base">Enter or Simulate Barcode</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-500">
          Native camera scanning runs automatically on iOS and Android. In a web browser, type or
          paste a barcode or item code below.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            autoFocus
            placeholder="e.g. 890100100101 or ING-BRIOCHE"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-3.5 text-base font-mono text-slate-900 focus:border-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-slate-900 text-white font-semibold py-3.5 text-sm active:scale-[0.99] transition"
          >
            Look Up Item
          </button>
        </form>

        {quickBarcodes.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Quick simulate scan
            </p>
            <div className="grid grid-cols-2 gap-2">
              {quickBarcodes.map((item) => (
                <button
                  key={item.item_code}
                  type="button"
                  onClick={() => {
                    onSubmit(item.barcodes[0]);
                    setCode('');
                    onClose();
                  }}
                  className="text-left rounded-xl border border-slate-200 px-3 py-2 active:bg-slate-50"
                >
                  <p className="text-xs font-semibold text-slate-800 truncate">{item.item_name}</p>
                  <p className="text-[11px] font-mono text-slate-500">{item.barcodes[0]}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
