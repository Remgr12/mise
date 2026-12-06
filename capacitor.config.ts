import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.mise.inventory',
  appName: 'mise',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    // Route fetch/XHR through native HTTP on iOS/Android to avoid browser CORS restrictions
    // and let native cookie storage persist ERPNext session cookies across requests.
    CapacitorHttp: {
      enabled: true,
    },
    CapacitorCookies: {
      enabled: true,
    },
  },
};

export default config;
