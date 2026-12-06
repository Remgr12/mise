import { Loader2 } from 'lucide-react';
import { AppShell } from './components/AppShell';
import { AppProvider, useApp } from './context/AppContext';
import { LoginScreen } from './screens/LoginScreen';
import { RestockScreen } from './screens/RestockScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ShiftScreen } from './screens/ShiftScreen';
import { StockScreen } from './screens/StockScreen';
import { WasteScreen } from './screens/WasteScreen';

function AppRouter() {
  const { booting, auth, demoMode, activeWarehouse, activeTab } = useApp();

  if (booting) {
    return (
      <div className="min-h-full flex flex-col items-center justify-center gap-3 bg-slate-50 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin text-slate-900" />
        <p className="text-xs font-medium">Loading mise…</p>
      </div>
    );
  }

  const ready = (demoMode || Boolean(auth)) && Boolean(activeWarehouse);
  if (!ready) {
    return <LoginScreen />;
  }

  return (
    <AppShell>
      {activeTab === 'stock' && <StockScreen />}
      {activeTab === 'waste' && <WasteScreen />}
      {activeTab === 'restock' && <RestockScreen />}
      {activeTab === 'shift' && <ShiftScreen />}
      {activeTab === 'settings' && <SettingsScreen />}
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
