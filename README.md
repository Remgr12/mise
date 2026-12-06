# mise

**What it solves:** `mise` lets kitchen, food-truck, and floor staff handle daily inventory checks, waste logging, restocking, and shift closing checklists on a phone in seconds without opening a laptop.  
**How it works:** It connects directly to your live ERPNext instance over standard Frappe REST endpoints (`/api/method/login`, `/api/resource/Bin`, `/api/resource/Item`, and `/api/resource/Stock Entry`) using either standard staff credentials or an API key/secret, and includes a hidden offline Demo Mode for testing without a server.  
**Tech stack:** TypeScript, React, Vite, and Tailwind CSS wrapped in Capacitor for iOS (`ios/`) and Android (`android/`) with Capacitor Preferences, Capacitor HTTP/Cookies, and native camera barcode scanning.

## Features

- **Staff Login & Warehouse Selection:** Remembers your ERPNext server URL, signs in via standard username/email & password (with a collapsible **Advanced / API Token Login** option), and lets staff pick or switch their active warehouse.
- **Quick Stock & Low-Stock View:** Pulls live `Bin` and `Item` stock levels, filters low-stock items (at or below reorder level) in one tap, and supports instant search by name, item code, or barcode scan (native camera on iOS/Android, manual/simulated modal fallback on web).
- **3-Step Waste & Spoilage Logging:** Select item → enter quantity & unit → pick reason (`Spoilage`, `Over-prep`, `Damaged`, `Expired`) + optional note → submits a real ERPNext `Stock Entry` (`Material Issue`).
- **Quick Restock / Receiving:** Logs incoming deliveries or positive adjustments on the spot as an ERPNext `Stock Entry` (`Material Receipt`).
- **Daily Shift Summary & Closing Checklist:** Shows today's submitted waste/restock entries, live low-stock count, and a persistent daily closing checklist.
- **Hidden Developer & Demo Mode:** Unlock offline kitchen sandbox data, reset demo state, and inspect recent API request logs.

## Local Web Development

```bash
npm install
npm run dev
```

Run unit tests and production build:

```bash
npm test
npm run build
```

## Connecting to ERPNext

1. Open the app and enter your ERPNext server URL (for example, `https://erp.example.com`).
2. Sign in with your ERPNext username/email and password, or expand **Advanced / API Token Login** to enter an `api_key` and `api_secret` generated from **User → API Access**.
3. Pick your default **Warehouse** to start managing stock.

### CORS Notes (Web vs. Native Mobile)

- **Native iOS & Android:** `capacitor.config.ts` enables `CapacitorHttp` and `CapacitorCookies`, so requests go through the native HTTP stack and bypass browser CORS restrictions automatically.
- **Web Browsers:** Browsers enforce CORS when calling a remote ERPNext origin. Add your web app origin to your Frappe site's `site_config.json` and restart bench:

```json
{
  "allow_cors": "http://localhost:5173"
}
```

(Or set `"allow_cors": "*"` for testing with API Token authentication; note that cookie-based session login in a browser requires an explicit origin rather than `*` and HTTPS with `SameSite=None; Secure` cookies across domains.)

## Unlocking Demo / Offline Sandbox Mode

No live ERPNext instance handy? You can try every feature with pre-populated kitchen/food-truck inventory data:

- **From Settings:** Tap the **`mise v0.1.0`** version badge **5 times** (or expand **Advanced** and toggle **Developer Mode**), then enable **Demo / Offline Sandbox Mode**.
- **From the Login Screen:** Tap the **`mise v0.1.0`** version badge at the bottom **5 times** to reveal **Launch Demo / Offline Sandbox**.

Inside **Developer Options** in Settings you can also reset demo data back to its initial state and inspect recent API request logs.

## Building for iOS & Android (Capacitor)

After making changes to the web app, build and sync assets into the native projects:

```bash
npm run cap:sync
```

### iOS (requires macOS + Xcode)

```bash
npm run cap:ios
```

This builds the web bundle, syncs Capacitor plugins (Swift Package Manager), and opens `ios/App/App.xcodeproj` in Xcode. Select a simulator or device and run. Camera usage permission (`NSCameraUsageDescription`) is pre-configured in `ios/App/App/Info.plist`.

### Android (requires Android Studio + JDK)

```bash
npm run cap:android
```

This builds, syncs Gradle plugins, and opens `android/` in Android Studio. Build or run directly on an emulator or physical device. Camera permission (`android.permission.CAMERA`) is pre-configured in `android/app/src/main/AndroidManifest.xml`.
