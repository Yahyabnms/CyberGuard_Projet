import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AppState } from "react-native";
import { AuthError, authService } from "./authService";
import { vaultService } from "../integrations/vaultService";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DEFAULT_INACTIVITY_DELAY_MS,
  INACTIVITY_DELAY_KEY,
} from "../integrations/inactivityPolicy";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState(null);
  const [inactivityDelayMs, setInactivityDelayMsState] =
    useState(DEFAULT_INACTIVITY_DELAY_MS);

  useEffect(() => {
    void authService.restoreSession().then((restored) => {
      setSession(restored);
      setIsRestoring(false);
    }).catch(() => {
      setSession(null);
      setError("Impossible de restaurer la session.");
      setIsRestoring(false);
    });
  }, []);

  const runPending = useCallback(async (action) => {
    setIsPending(true);
    setError(null);
    try {
      const nextSession = await action();
      setSession(nextSession);
      return nextSession;
    } catch (caught) {
      if (caught instanceof AuthError) setError(caught.message);
      else setError(
        caught instanceof Error && caught.message
          ? caught.message
          : "Une erreur réseau ou système est survenue.",
      );
      throw caught;
    } finally {
      setIsPending(false);
    }
  }, []);

  const register = useCallback(
    (input) => runPending(() => authService.register(input)).then(() => undefined),
    [runPending],
  );
  const login = useCallback(
    (input) => runPending(() => authService.login(input)).then(() => undefined),
    [runPending],
  );

  const logout = useCallback(async () => {
    setIsPending(true);
    setError(null);
    try {
      await authService.logout();
      setSession(null);
    } catch {
      setError("Impossible de terminer la déconnexion.");
    } finally {
      setIsPending(false);
    }
  }, []);

  useEffect(() => {
    if (!session) return;

    let timer = null;

    const schedule = async () => {
      const saved = await AsyncStorage.getItem(INACTIVITY_DELAY_KEY);
      const nextDelay = saved ? Number(saved) : inactivityDelayMs;
      if (!saved) setInactivityDelayMsState(nextDelay);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void vaultService.lock();
        void authService.logout();
        setSession(null);
      }, nextDelay);
    };

    const onAppStateChange = (state) => {
      if (state === "active") void schedule();
      else if (state === "background" || state === "inactive") {
        if (timer) clearTimeout(timer);
      }
    };

    void schedule();
    const subscription = AppState.addEventListener("change", onAppStateChange);
    return () => {
      if (timer) clearTimeout(timer);
      subscription.remove();
    };
  }, [session, inactivityDelayMs]);

  const setInactivityDelayMs = useCallback(async (delayMs) => {
    await AsyncStorage.setItem(INACTIVITY_DELAY_KEY, String(delayMs));
    setInactivityDelayMsState(delayMs);
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      isRestoring,
      isPending,
      error,
      register,
      login,
      logout,
      clearError: () => setError(null),
      setInactivityDelayMs,
    }),
    [session, isRestoring, isPending, error, register, login, logout, setInactivityDelayMs],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
