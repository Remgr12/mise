import { Capacitor } from '@capacitor/core';

export type BarcodeScanOutcome =
  | { status: 'scanned'; code: string }
  | { status: 'cancelled' }
  | { status: 'fallback'; reason: string };

// Lazily load @capacitor/barcode-scanner on native only so web builds don't bundle html5-qrcode.
export async function scanBarcodeNativeOrFallback(): Promise<BarcodeScanOutcome> {
  if (!Capacitor.isNativePlatform()) {
    return { status: 'fallback', reason: 'web' };
  }

  try {
    const {
      CapacitorBarcodeScanner,
      CapacitorBarcodeScannerCameraDirection,
      CapacitorBarcodeScannerScanOrientation,
      CapacitorBarcodeScannerTypeHint,
    } = await import('@capacitor/barcode-scanner');

    const result = await CapacitorBarcodeScanner.scanBarcode({
      hint: CapacitorBarcodeScannerTypeHint.ALL,
      scanInstructions: 'Align item barcode inside the frame',
      cameraDirection: CapacitorBarcodeScannerCameraDirection.BACK,
      scanOrientation: CapacitorBarcodeScannerScanOrientation.PORTRAIT,
    });

    const code = result?.ScanResult?.trim();
    if (!code) return { status: 'cancelled' };
    return { status: 'scanned', code };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Camera scanner unavailable';
    if (/cancel/i.test(msg)) {
      return { status: 'cancelled' };
    }
    return { status: 'fallback', reason: msg };
  }
}
