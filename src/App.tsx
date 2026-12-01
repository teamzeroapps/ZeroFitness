import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppDataProvider } from './state/AppDataProvider';
import { Layout } from './components/Layout';
import { TodayPage } from './pages/TodayPage';
import { CabinetPage } from './pages/CabinetPage';
import { HistoryPage } from './pages/HistoryPage';

export function App() {
  return (
    <AppDataProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<TodayPage />} />
            <Route path="schrank" element={<CabinetPage />} />
            <Route path="verlauf" element={<HistoryPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </AppDataProvider>
  );
}
