import {
  createContext,
  useContext,
  useMemo,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem("sweety_token")
  );

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sweety_user"));
    } catch {
      return null;
    }
  });

  const saveSession = (data) => {
    localStorage.setItem("sweety_token", data.token);
    localStorage.setItem("sweety_user", JSON.stringify(data.user));

    setToken(data.token);
    setUser(data.user);
  };

  const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    saveSession(response.data);
    return response.data;
  };

  const register = async (details) => {
    const response = await api.post("/auth/register", details);
    saveSession(response.data);
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem("sweety_token");
    localStorage.removeItem("sweety_user");

    setToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({ token, user, login, register, logout }),
    [token, user]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}