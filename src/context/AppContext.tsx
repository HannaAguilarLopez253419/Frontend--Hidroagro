import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  DEMO_PARCELS,
  DEMO_RAIN_EVENTS,
  DEMO_USERS,
  runDemoSimulationPreview,
} from '../data/demoData';
import { hydroApi, isApiConfigured, TOKEN_STORAGE_KEY } from '../services/api';
import type { Parcel, RainEvent, SimulationResult, UserAccount, UserRole } from '../types/hydro';

interface AppContextValue {
  apiConnected: boolean;
  authLoading: boolean;
  currentUser: UserAccount | null;
  users: UserAccount[];
  parcels: Parcel[];
  activeParcelId: string;
  activeParcel: Parcel;
  rainEvents: RainEvent[];
  simulations: SimulationResult[];
  activeSimulation: SimulationResult;
  login: (email: string, password: string) => Promise<void>;
  loginAsDemoRole: (rol: UserRole, email?: string) => void;
  logout: () => Promise<void>;
  refreshParcels: () => Promise<void>;
  setActiveParcelId: (id: string) => void;
  addParcel: (parcel: Parcel) => Promise<void>;
  updateParcel: (parcel: Parcel, changeNote?: string) => Promise<void>;
  deleteParcel: (id: string) => Promise<void>;
  addRainEvent: (event: RainEvent) => void;
  addSimulation: (sim: SimulationResult) => void;
  setActiveSimulationId: (id: string) => void;
  addUser: (user: UserAccount) => void;
  updateUserRole: (userId: string, rol: UserRole) => void;
  toggleUserActive: (userId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const apiConnected = isApiConfigured();

  const initialSim = useMemo(
    () =>
      runDemoSimulationPreview({
        parcel: DEMO_PARCELS[0],
        lluvia: { precipitacion_mm: 50, duracion_h: 1, origen: 'capturada por el usuario' },
        lluviaAnualMm: 700,
        incluirVecinas: true,
      }),
    []
  );

  const [authLoading, setAuthLoading] = useState<boolean>(
    () => apiConnected && Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [users, setUsers] = useState<UserAccount[]>(apiConnected ? [] : DEMO_USERS);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(
    apiConnected ? null : DEMO_USERS[0]
  );
  const [parcels, setParcels] = useState<Parcel[]>(apiConnected ? [] : DEMO_PARCELS);
  const [activeParcelId, setActiveParcelId] = useState<string>(
    apiConnected ? '' : DEMO_PARCELS[0].id
  );
  const [rainEvents, setRainEvents] = useState<RainEvent[]>(apiConnected ? [] : DEMO_RAIN_EVENTS);
  const [simulations, setSimulations] = useState<SimulationResult[]>(
    apiConnected ? [] : [initialSim]
  );
  const [activeSimulationId, setActiveSimulationId] = useState<string>(
    apiConnected ? '' : (initialSim.id ?? 'sim-0')
  );

  const loadBackendData = useCallback(async () => {
    const [loadedParcels, loadedSims] = await Promise.all([
      hydroApi.listParcels(),
      hydroApi.listSimulations().catch(() => [] as SimulationResult[]),
    ]);
    setParcels(loadedParcels);
    if (loadedParcels.length > 0) {
      setActiveParcelId((prev) =>
        loadedParcels.some((p) => p.id === prev) ? prev : loadedParcels[0].id
      );
    } else {
      setActiveParcelId('');
    }
    setSimulations(loadedSims);
    if (loadedSims.length > 0 && loadedSims[0].id) {
      setActiveSimulationId(loadedSims[0].id);
    }
  }, []);

  useEffect(() => {
    if (!apiConnected) return;
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setAuthLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const me = await hydroApi.getMe();
        if (cancelled) return;
        setCurrentUser(me);
        await loadBackendData();
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (!cancelled) {
          setCurrentUser(null);
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [apiConnected, loadBackendData]);

  const activeParcel = useMemo(
    () => parcels.find((p) => p.id === activeParcelId) ?? parcels[0] ?? DEMO_PARCELS[0],
    [parcels, activeParcelId]
  );

  const activeSimulation = useMemo(
    () =>
      simulations.find((s) => s.id === activeSimulationId) ??
      simulations.find((s) => s.parcela_id === activeParcel.id) ??
      simulations[0] ??
      initialSim,
    [simulations, activeSimulationId, activeParcel.id, initialSim]
  );

  const login = async (email: string, password: string) => {
    const data = await hydroApi.login(email, password);
    setCurrentUser(data.usuario);
    await loadBackendData();
  };

  const loginAsDemoRole = (rol: UserRole, email?: string) => {
    if (apiConnected) return;
    const found =
      users.find((u) => (email ? u.email.toLowerCase() === email.toLowerCase() : u.rol === rol)) ??
      users.find((u) => u.rol === rol) ??
      users[0];
    setCurrentUser(found);
  };

  const logout = async () => {
    if (apiConnected) {
      await hydroApi.logout();
      setParcels([]);
      setSimulations([]);
      setActiveParcelId('');
      setActiveSimulationId('');
    }
    setCurrentUser(null);
  };

  const refreshParcels = async () => {
    if (!apiConnected) return;
    await loadBackendData();
  };

  const addParcel = async (parcel: Parcel) => {
    if (apiConnected) {
      const created = await hydroApi.createParcel(parcel);
      setParcels((prev) => [created, ...prev]);
      setActiveParcelId(created.id);
      return;
    }
    setParcels((prev) => [parcel, ...prev]);
    setActiveParcelId(parcel.id);
  };

  const updateParcel = async (parcel: Parcel, changeNote?: string) => {
    if (apiConnected) {
      const updated = await hydroApi.updateParcel(parcel.id, parcel);
      setParcels((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      return;
    }
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const updated: Parcel = {
      ...parcel,
      actualizado_en: now.slice(0, 10),
      historial: changeNote
        ? [
            {
              id: `h-${Date.now()}`,
              fecha: now,
              usuario: currentUser?.nombre ?? 'Usuario',
              detalle: changeNote,
            },
            ...parcel.historial,
          ]
        : parcel.historial,
    };
    setParcels((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const deleteParcel = async (id: string) => {
    if (apiConnected) {
      await hydroApi.deleteParcel(id);
    }
    setParcels((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (next.length > 0 && activeParcelId === id) {
        setActiveParcelId(next[0].id);
      } else if (next.length === 0) {
        setActiveParcelId('');
      }
      return next;
    });
  };

  const addRainEvent = (event: RainEvent) => {
    setRainEvents((prev) => [event, ...prev]);
  };

  const addSimulation = (sim: SimulationResult) => {
    const withId = apiConnected ? sim : { ...sim, id: sim.id ?? `sim-${Date.now()}` };
    setSimulations((prev) => [withId, ...prev]);
    if (withId.id) {
      setActiveSimulationId(withId.id);
    }
  };

  const addUser = (user: UserAccount) => setUsers((prev) => [user, ...prev]);

  const updateUserRole = (userId: string, rol: UserRole) =>
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, rol } : u)));

  const toggleUserActive = (userId: string) =>
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, activo: !u.activo } : u)));

  return (
    <AppContext.Provider
      value={{
        apiConnected,
        authLoading,
        currentUser,
        users,
        parcels,
        activeParcelId,
        activeParcel,
        rainEvents,
        simulations,
        activeSimulation,
        login,
        loginAsDemoRole,
        logout,
        refreshParcels,
        setActiveParcelId,
        addParcel,
        updateParcel,
        deleteParcel,
        addRainEvent,
        addSimulation,
        setActiveSimulationId,
        addUser,
        updateUserRole,
        toggleUserActive,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
