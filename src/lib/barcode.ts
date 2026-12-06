import { Capacitor } from '@capacitor/core';
import {
  CapacitorBarcodeScanner,
  CapacitorBarcodeScannerCameraDirection,
  CapacitorBarcodeScannerScanOrientation,
  CapacitorBarcodeScannerTypeHint,
} from '@capacitor/barcode-scanner';

export type BarcodeScanOutcome =
  | { status: 'scanned'; code: string }
  | { status: 'cancelled' }
  | { status: 'fallback'; reason: string };

/**
 * Uses the native camera scanner on iOS/Android via Capacitor.
 * On web browsers (or if native scanning is unavailable), returns 'fallback'
 * so the UI can open the manual/simulated barcode entry modal.
 */
export async function scanBarcodeNativeOrFallback(): Promise<BarcodeScanOutcome> {
  if (!Capacitor.isNativePlatform()) {
    return { status: 'fallback', reason: 'web' };
  }

  try {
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
