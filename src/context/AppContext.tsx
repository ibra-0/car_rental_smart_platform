import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { LocationItem, User } from "../types";
import { setAccessToken, setUnauthorizedHandler } from "../services/api";
import { authService } from "../services/authService";
import {
  locationService,
  notificationService,
} from "../services/platformService";

interface AppState {
  user: User | null;
  locations: LocationItem[];
  unreadCount: number;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
  updateProfile: (name: string, phone: string) => Promise<User>;
  refreshLocations: () => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
}

const Context = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const logout = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setUnreadCount(0);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const refreshLocations = useCallback(async () => {
    try {
      setLocations(await locationService.list());
    } catch {
      setLocations([]);
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const data = await notificationService.list();
      setUnreadCount(data.unreadCount);
    } catch {
      setUnreadCount(0);
    }
  }, []);

  useEffect(() => {
    let active = true;
    locationService
      .list()
      .then((items) => {
        if (active) setLocations(items);
      })
      .catch(() => {
        if (active) setLocations([]);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login(email: string, password: string): Promise<User> {
    const token = await authService.login(email, password);
    setAccessToken(token);
    try {
      const me = await authService.me();
      setUser(me);
      void refreshUnreadCount();
      return me;
    } catch (err) {
      setAccessToken(null);
      throw err;
    }
  }

  async function register(
    name: string,
    email: string,
    password: string,
  ): Promise<User> {
    await authService.register(name, email, password);
    return login(email, password);
  }

  async function updateProfile(name: string, phone: string): Promise<User> {
    const updated = await authService.updateProfile(name, phone);
    setUser(updated);
    return updated;
  }

  return (
    <Context.Provider
      value={{
        user,
        locations,
        unreadCount,
        login,
        register,
        logout,
        updateProfile,
        refreshLocations,
        refreshUnreadCount,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useApp() {
  const context = useContext(Context);
  if (!context) throw new Error("AppProvider is missing");
  return context;
}
