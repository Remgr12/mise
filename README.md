# mise

**What it solves:** Kitchen and floor staff can check stock, log waste, record incoming deliveries, and run shift closing checklists on a phone without needing a laptop.  
**How it works:** The app talks directly to a live ERPNext instance over Frappe's REST API (`/api/method/login`, `/api/resource/Bin`, `/api/resource/Item`, `/api/resource/Stock Entry`) using either standard staff credentials or an API key/secret, and ships with a hidden offline demo mode for testing.  
**Tech stack:** TypeScript, React, Vite, and Tailwind CSS wrapped with Capacitor for iOS (`ios/`) and Android (`android/`), using Capacitor Preferences, Capacitor HTTP/Cookies, and native camera barcode scanning.

## What's included

- Staff login with remembered server URL, warehouse picker, and a collapsible API token login option.
- Stock and low-stock view backed by ERPNext `Bin` and `Item` records, with search and barcode lookup (native camera scanner on iOS/Android, manual input modal on web).
- Three-step waste and spoilage logging that submits a `Stock Entry` (`Material Issue`) with the selected reason (`Spoilage`, `Over-prep`, `Damaged`, `Expired`) and optional note.
- Quick restock / receiving flow that submits a `Stock Entry` (`Material Receipt`).
- Daily shift summary showing today's submitted waste and restock entries, low-stock count, and a persistent closing checklist.
- Settings screen with active warehouse switching, account info/logout, and hidden Developer Options.

## Local development

```bash
npm install
npm run dev
```

Tests and production build:

```bash
npm test
npm run build
```

## Connecting to ERPNext

1. Enter your ERPNext server URL (for example, `https://erp.example.com`).
2. Sign in with a normal ERPNext username/email and password, or expand **Advanced / API Token Login** to use an `api_key` and `api_secret` from **User > API Access**.
3. Pick your default warehouse.

### CORS notes (web vs. native mobile)

- **iOS and Android:** `capacitor.config.ts` enables `CapacitorHttp` and `CapacitorCookies`, so API traffic goes through the native HTTP stack and avoids browser CORS restrictions.
- **Web browsers:** Add your web origin to your Frappe site's `site_config.json` and restart bench:

```json
{
  "allow_cors": "http://localhost:5173"
}
```

Cookie-based session login in a browser requires an explicit origin (not `*`) and HTTPS with `SameSite=None; Secure` cookies across domains. API token auth works with standard CORS headers.

## Demo / offline sandbox mode

To try the app without a live ERPNext server:

- **In Settings:** tap the `mise v0.1.0` version badge 5 times (or open **Advanced** and toggle **Developer Mode**), then turn on **Demo / Offline Sandbox Mode**.
- **On the Login screen:** tap the `mise v0.1.0` version badge at the bottom 5 times to reveal **Launch Demo / Offline Sandbox**.

Developer Options also include a **Reset Demo Data** button and a recent API request log viewer.

## Building for iOS and Android

Build the web bundle and sync assets/plugins into both native projects:

```bash
npm run cap:sync
```

### iOS (macOS + Xcode)

```bash
npm run cap:ios
```

Opens `ios/App/App.xcodeproj` in Xcode (plugins are managed via Swift Package Manager). `NSCameraUsageDescription` is already set in `ios/App/App/Info.plist`.

### Android (Android Studio + JDK)

```bash
npm run cap:android
```

Opens `android/` in Android Studio. `android.permission.CAMERA` is already set in `android/app/src/main/AndroidManifest.xml`.
