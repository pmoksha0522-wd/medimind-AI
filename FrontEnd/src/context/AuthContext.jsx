
import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user"));
      const token = localStorage.getItem("token");
      if (!token || !storedUser || typeof storedUser !== "object" || !storedUser.role) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        return null;
      }
      return storedUser;
    } catch {
      return null;
    }
  });

  const [isVerified, setIsVerified] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user")) || null;
      const token = localStorage.getItem("token");
      return Boolean(token && user && typeof user === "object" && user.role && user.isVerified);
    } catch {
      return false;
    }
  });

  const login = (data) => {
    if (!data?.token || !data?.user || typeof data.user !== "object" || !data.user.role) {
      throw new Error("Login response is missing a valid user session.");
    }
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    setIsVerified(data.user?.isVerified || false);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setIsVerified(false);
  };

  return (
    <AuthContext.Provider value={{ user, isVerified, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
