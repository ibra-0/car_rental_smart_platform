import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { LocationItem, User } from "../types";
import {
  ApiError,
  setAccessToken,
  setUnauthorizedHandler,
} from "../services/api";
import { useI18n } from "../i18n";
import { Button } from "../components/ui/Button";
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
const sessions = new BroadcastChannel("driverent-session");

export function AppProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [user, setUser] = useState<User | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [sessionError, setSessionError] = useState<
    "auth.restoreFailed" | "auth.logoutFailed" | null
  >(null);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setUnreadCount(0);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    sessions.onmessage = () => window.location.reload();
    return () => {
      setUnauthorizedHandler(null);
      sessions.onmessage = null;
    };
  }, [clearSession]);

  async function logout() {
    try {
      await authService.logout();
      clearSession();
      sessions.postMessage("logout");
      setSessionError(null);
    } catch {
      setSessionError("auth.logoutFailed");
    }
  }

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

  const loadProfile = useCallback(
    async (token: string) => {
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
    },
    [refreshUnreadCount],
  );

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function restore() {
      try {
        const token = await authService.restore(signal);
        if (token && !signal.aborted) await loadProfile(token);
      } catch (error) {
        if (
          !signal.aborted &&
          !(error instanceof ApiError && error.status === 401)
        ) {
          setSessionError("auth.restoreFailed");
        }
      } finally {
        if (!signal.aborted) setRestoring(false);
      }
    }
    void restore();
    return () => controller.abort();
  }, [loadProfile]);

  async function login(email: string, password: string): Promise<User> {
    const me = await loadProfile(await authService.login(email, password));
    sessions.postMessage("login");
    return me;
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

  if (restoring) {
    return (
      <div className="loading" role="status">
        {t("app.loading")}
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="container page">
        <p role="alert">{t(sessionError)}</p>
        <Button
          onClick={
            sessionError === "auth.logoutFailed"
              ? logout
              : () => window.location.reload()
          }
        >
          {t("error.retry")}
        </Button>
      </div>
    );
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
