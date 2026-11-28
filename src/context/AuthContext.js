import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, loadSession, saveSession, saveUser, clearSession, setUnauthorizedHandler } from "../lib/api";
import { clearOfflineData } from "../lib/offline";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    await clearSession();
    // Remove the offline copy of this user's money data from the phone.
    await clearOfflineData().catch((e) => console.log("Clearing offline data failed:", e?.message));
    setUser(null);
  }, []);

  // On app start: restore the saved login, then confirm it with the server.
  useEffect(() => {
    setUnauthorizedHandler(() => logout());
    (async () => {
      const session = await loadSession();
      if (session) {
        setUser(session.user);
        api("/auth/me")
          .then(({ user: fresh }) => {
            setUser(fresh);
            saveUser(fresh);
          })
          .catch(() => {}); // offline: keep the saved login
      }
      setLoading(false);
    })();
  }, [logout]);

  const login = async (email, password) => {
    try {
      const { token, user: u } = await api("/auth/login", { method: "POST", body: { email, password } });
      await saveSession(token, u);
      setUser(u);
      return { success: true };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const register = async (name, email, password) => {
    try {
      const { token, user: u } = await api("/auth/register", { method: "POST", body: { name, email, password } });
      await saveSession(token, u);
      setUser(u);
      return { success: true };
    } catch (err) {
      return { success: false, message: err.message, errors: err.errors };
    }
  };

  // After editing the profile name.
  const updateUser = (changes) =>
    setUser((u) => {
      const next = { ...u, ...changes };
      saveUser(next);
      return next;
    });

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
