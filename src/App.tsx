import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AppProvider, useApp } from './context/AppContext';
import { ROLES_INFO } from './data/constants';
import { AdminPage } from './pages/AdminPage';
import { ComparisonPage } from './pages/ComparisonPage';
import { DashboardPage } from './pages/DashboardPage';
import { FieldDataPage } from './pages/FieldDataPage';
import { LoginPage } from './pages/LoginPage';
import { ParcelsPage } from './pages/ParcelsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SimulationPage } from './pages/SimulationPage';
import { Terrain3DPage } from './pages/Terrain3DPage';

function AppRoutes() {
  const { currentUser } = useApp();

  if (!currentUser) {
    return <LoginPage />;
  }

  const isAdmin = ROLES_INFO[currentUser.rol].puedeAdmin;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/parcelas" element={<ParcelsPage />} />
        <Route path="/datos-campo" element={<FieldDataPage />} />
        <Route path="/modelo-3d" element={<Terrain3DPage />} />
        <Route path="/simulacion" element={<SimulationPage />} />
        <Route path="/comparacion" element={<ComparisonPage />} />
        <Route path="/reportes" element={<ReportsPage />} />
        <Route
          path="/admin"
          element={isAdmin ? <AdminPage /> : <Navigate to="/" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
