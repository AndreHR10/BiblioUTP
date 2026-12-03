import { createContext, useContext, useMemo, useState } from "react";
import { TOKEN_STORAGE_KEY, api } from "../services/api.js";

const AuthContext = createContext(null);
const STORAGE_KEY = "biblioutp-estudiante";

function getSavedUser() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const user = saved ? JSON.parse(saved) : null;
    if (user?.rol === "estudiante" && token) {
      return user;
    }
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return null;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser);

  const login = async (correo, password) => {
    const response = await api.post("/auth/login", { correo, password });
    const { token, usuario } = response.data || {};
    if (!token || usuario?.rol !== "estudiante") {
      return false;
    }

    const student = {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      codigo: usuario.codigo,
      rol: usuario.rol
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(student));
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    setUser(student);
    return true;
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
  };

  const value = useMemo(() => ({ user, login, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider.");
  return context;
}
