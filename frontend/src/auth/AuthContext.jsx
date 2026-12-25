import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  getCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
} from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    getCurrentUser(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setUser(result.user);
        }
      })
      .catch((requestError) => {
        if (
          !controller.signal.aborted &&
          requestError.name !== "AbortError" &&
          requestError.status !== 401
        ) {
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  async function login(credentials) {
    const result = await loginAccount(credentials);
    setUser(result.user);
    setError("");
    return result.user;
  }

  async function register(account) {
    const result = await registerAccount(account);
    setUser(result.user);
    setError("");
    return result.user;
  }

  async function logout() {
    await logoutAccount();
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, loading, error, login, register, logout, setUser }),
    [user, loading, error],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
