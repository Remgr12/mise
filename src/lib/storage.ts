import { Preferences } from '@capacitor/preferences';
import type { AuthConfig, ChecklistItem } from '../types';

const KEYS = {
  SERVER_URL: 'mise.serverUrl',
  AUTH: 'mise.auth',
  WAREHOUSE: 'mise.warehouse',
  DEV_MODE: 'mise.devMode',
  DEMO_MODE: 'mise.demoMode',
  DEMO_DATA: 'mise.demoData',
  CHECKLIST_PREFIX: 'mise.checklist.',
} as const;

async function getJson<T>(key: string): Promise<T | null> {
  const { value } = await Preferences.get({ key });
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

async function setJson<T>(key: string, data: T): Promise<void> {
  await Preferences.set({ key, value: JSON.stringify(data) });
}

export const storage = {
  async getServerUrl(): Promise<string> {
    const { value } = await Preferences.get({ key: KEYS.SERVER_URL });
    return value ?? '';
  },

  async setServerUrl(url: string): Promise<void> {
    await Preferences.set({ key: KEYS.SERVER_URL, value: url });
  },

  async getAuth(): Promise<AuthConfig | null> {
    return getJson<AuthConfig>(KEYS.AUTH);
  },

  async setAuth(auth: AuthConfig | null): Promise<void> {
    if (!auth) {
      await Preferences.remove({ key: KEYS.AUTH });
      return;
    }
    await setJson(KEYS.AUTH, auth);
    if (auth.serverUrl) {
      await Preferences.set({ key: KEYS.SERVER_URL, value: auth.serverUrl });
    }
  },

  async getWarehouse(): Promise<string> {
    const { value } = await Preferences.get({ key: KEYS.WAREHOUSE });
    return value ?? '';
  },

  async setWarehouse(warehouse: string): Promise<void> {
    if (!warehouse) {
      await Preferences.remove({ key: KEYS.WAREHOUSE });
      return;
    }
    await Preferences.set({ key: KEYS.WAREHOUSE, value: warehouse });
  },

  async getDevMode(): Promise<boolean> {
    const { value } = await Preferences.get({ key: KEYS.DEV_MODE });
    return value === 'true';
  },

  async setDevMode(enabled: boolean): Promise<void> {
    await Preferences.set({ key: KEYS.DEV_MODE, value: String(enabled) });
  },

  async getDemoMode(): Promise<boolean> {
    const { value } = await Preferences.get({ key: KEYS.DEMO_MODE });
    return value === 'true';
  },

  async setDemoMode(enabled: boolean): Promise<void> {
    await Preferences.set({ key: KEYS.DEMO_MODE, value: String(enabled) });
  },

  async getDemoSnapshot<T>(): Promise<T | null> {
    return getJson<T>(KEYS.DEMO_DATA);
  },

  async setDemoSnapshot<T>(data: T | null): Promise<void> {
    if (!data) {
      await Preferences.remove({ key: KEYS.DEMO_DATA });
      return;
    }
    await setJson(KEYS.DEMO_DATA, data);
  },

  async getChecklist(dateKey: string): Promise<ChecklistItem[] | null> {
    return getJson<ChecklistItem[]>(`${KEYS.CHECKLIST_PREFIX}${dateKey}`);
  },

  async setChecklist(dateKey: string, items: ChecklistItem[]): Promise<void> {
    await setJson(`${KEYS.CHECKLIST_PREFIX}${dateKey}`, items);
  },
};
