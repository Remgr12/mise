import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Package,
  PackagePlus,
  ScanBarcode,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { BarcodeModal } from '../components/BarcodeModal';
import { useApp } from '../context/AppContext';
import { scanBarcodeNativeOrFallback } from '../lib/barcode';
import { filterStockItems, findItemByBarcode, isLowStock } from '../lib/stockFilter';

export function StockScreen() {
  const { items, loadingData, dataError, refreshData, openItemAction } = useApp();
  const [query, setQuery] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [barcodeModalOpen, setBarcodeModalOpen] = useState(false);
  const [scanNotice, setScanNotice] = useState<string | null>(null);

  const lowStockCount = useMemo(() => items.filter(isLowStock).length, [items]);
  const filtered = useMemo(
    () => filterStockItems(items, query, lowStockOnly),
    [items, query, lowStockOnly]
  );

  const applyScannedCode = (code: string) => {
    const match = findItemByBarcode(items, code);
    setLowStockOnly(false);
    setQuery(match ? match.item_code : code);
    setScanNotice(
      match
        ? `Matched "${match.item_name}" (${code})`
        : `No exact barcode match for "${code}", showing search results`
    );
  };

  const handleScanClick = async () => {
    setScanNotice(null);
    const outcome = await scanBarcodeNativeOrFallback();
    if (outcome.status === 'scanned') {
      applyScannedCode(outcome.code);
    } else if (outcome.status === 'fallback') {
      setBarcodeModalOpen(true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Search item, code, barcode…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setScanNotice(null);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setScanNotice(null);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleScanClick}
          aria-label="Scan barcode"
          className="h-[46px] px-3.5 rounded-xl bg-slate-900 text-white flex items-center gap-1.5 font-semibold text-sm shrink-0 active:scale-95 transition"
        >
          <ScanBarcode className="w-4 h-4" />
          <span>Scan</span>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setLowStockOnly(false)}
          className={`px-3.5 py-2 rounded-full text-xs font-semibold transition ${
            !lowStockOnly
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          All Items ({items.length})
        </button>

        <button
          type="button"
          onClick={() => setLowStockOnly((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition ${
            lowStockOnly
              ? 'bg-red-600 text-white'
              : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Low Stock ({lowStockCount})
        </button>
      </div>

      {scanNotice && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900"
        >
          <span>{scanNotice}</span>
          <button
            type="button"
            onClick={() => setScanNotice(null)}
            className="text-amber-700 font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {dataError && (
        <div role="alert" className="rounded-2xl bg-red-50 border border-red-200 p-4 space-y-2.5">
          <div className="flex items-start gap-2.5 text-sm text-red-700">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{dataError}</span>
          </div>
          <button
            type="button"
            onClick={refreshData}
            className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
          >
            Try Again
          </button>
        </div>
      )}

      {loadingData && items.length === 0 ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
          <Package className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="font-semibold text-slate-700 text-sm">
            {lowStockOnly ? 'No low-stock items right now' : 'No matching items'}
          </p>
          <p className="text-xs text-slate-500">
            {lowStockOnly
              ? 'Everything in this warehouse is above its reorder level.'
              : 'Try a different search term or clear filters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const low = isLowStock(item);
            return (
              <div
                key={item.item_code}
                className={`rounded-2xl bg-white border p-4 space-y-3 ${
                  low ? 'border-red-200' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-900 text-base truncate">
                        {item.item_name}
                      </h3>
                      {low && (
                        <span className="shrink-0 rounded-full bg-red-100 text-red-700 px-2 py-0.5 text-[10px] font-bold uppercase">
                          Low
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="font-mono">{item.item_code}</span> · {item.item_group}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-xl font-bold leading-tight tabular-nums ${
                        low ? 'text-red-600' : 'text-slate-900'
                      }`}
                    >
                      {item.actual_qty}{' '}
                      <span className="text-xs font-medium text-slate-500">
                        {item.stock_uom}
                      </span>
                    </p>
                    {item.reorder_level > 0 && (
                      <p className="text-[11px] text-slate-500">
                        Reorder ≤ {item.reorder_level}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openItemAction('waste', item)}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 text-slate-800 min-h-[44px] py-2.5 text-xs font-semibold active:bg-slate-200 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    Log Waste
                  </button>
                  <button
                    type="button"
                    onClick={() => openItemAction('restock', item)}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 text-slate-800 min-h-[44px] py-2.5 text-xs font-semibold active:bg-slate-200 transition"
                  >
                    <PackagePlus className="w-3.5 h-3.5 text-emerald-600" />
                    Restock
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <BarcodeModal
        open={barcodeModalOpen}
        onClose={() => setBarcodeModalOpen(false)}
        onSubmit={applyScannedCode}
        sampleItems={items}
      />
    </div>
  );
}
