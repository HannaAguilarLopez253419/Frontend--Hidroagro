import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  DEMO_PARCELS,
  DEMO_RAIN_EVENTS,
  DEMO_USERS,
  runDemoSimulationPreview,
} from '../data/demoData';
import { isApiConfigured } from '../services/api';
import type { Parcel, RainEvent, SimulationResult, UserAccount, UserRole } from '../types/hydro';

interface AppContextValue {
  apiConnected: boolean;
  currentUser: UserAccount | null;
  users: UserAccount[];
  parcels: Parcel[];
  activeParcelId: string;
  activeParcel: Parcel;
  rainEvents: RainEvent[];
  simulations: SimulationResult[];
  activeSimulation: SimulationResult;
  loginAsDemoRole: (rol: UserRole, email?: string) => void;
  logout: () => void;
  setActiveParcelId: (id: string) => void;
  addParcel: (parcel: Parcel) => void;
  updateParcel: (parcel: Parcel, changeNote?: string) => void;
  deleteParcel: (id: string) => void;
  addRainEvent: (event: RainEvent) => void;
  addSimulation: (sim: SimulationResult) => void;
  setActiveSimulationId: (id: string) => void;
  addUser: (user: UserAccount) => void;
  updateUserRole: (userId: string, rol: UserRole) => void;
  toggleUserActive: (userId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<UserAccount[]>(DEMO_USERS);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(DEMO_USERS[0]);
  const [parcels, setParcels] = useState<Parcel[]>(DEMO_PARCELS);
  const [activeParcelId, setActiveParcelId] = useState<string>(DEMO_PARCELS[0].id);
  const [rainEvents, setRainEvents] = useState<RainEvent[]>(DEMO_RAIN_EVENTS);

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

  const [simulations, setSimulations] = useState<SimulationResult[]>([initialSim]);
  const [activeSimulationId, setActiveSimulationId] = useState<string>(initialSim.id ?? 'sim-0');

  const activeParcel = useMemo(
    () => parcels.find((p) => p.id === activeParcelId) ?? parcels[0],
    [parcels, activeParcelId]
  );

  const activeSimulation = useMemo(
    () =>
      simulations.find((s) => s.id === activeSimulationId) ??
      simulations.find((s) => s.parcela_id === activeParcel.id) ??
      simulations[0],
    [simulations, activeSimulationId, activeParcel.id]
  );

  const loginAsDemoRole = (rol: UserRole, email?: string) => {
    const found =
      users.find((u) => (email ? u.email.toLowerCase() === email.toLowerCase() : u.rol === rol)) ??
      users.find((u) => u.rol === rol) ??
      users[0];
    setCurrentUser(found);
  };

  const logout = () => setCurrentUser(null);

  const addParcel = (parcel: Parcel) => {
    setParcels((prev) => [parcel, ...prev]);
    setActiveParcelId(parcel.id);
  };

  const updateParcel = (parcel: Parcel, changeNote?: string) => {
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

  const deleteParcel = (id: string) => {
    setParcels((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (next.length > 0 && activeParcelId === id) {
        setActiveParcelId(next[0].id);
      }
      return next;
    });
  };

  const addRainEvent = (event: RainEvent) => {
    setRainEvents((prev) => [event, ...prev]);
  };

  const addSimulation = (sim: SimulationResult) => {
    const withId = { ...sim, id: sim.id ?? `sim-${Date.now()}` };
    setSimulations((prev) => [withId, ...prev]);
    setActiveSimulationId(withId.id!);
  };

  const addUser = (user: UserAccount) => setUsers((prev) => [user, ...prev]);

  const updateUserRole = (userId: string, rol: UserRole) =>
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, rol } : u)));

  const toggleUserActive = (userId: string) =>
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, activo: !u.activo } : u)));

  return (
    <AppContext.Provider
      value={{
        apiConnected: isApiConfigured(),
        currentUser,
        users,
        parcels,
        activeParcelId,
        activeParcel,
        rainEvents,
        simulations,
        activeSimulation,
        loginAsDemoRole,
        logout,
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
