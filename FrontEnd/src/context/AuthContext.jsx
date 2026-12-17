
import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
<<<<<<< HEAD
      const storedUser = JSON.parse(localStorage.getItem("user"));
      const token = localStorage.getItem("token");
      if (!token || !storedUser || typeof storedUser !== "object" || !storedUser.role) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        return null;
      }
      return storedUser;
=======
      return JSON.parse(localStorage.getItem("user")) || null;
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    } catch {
      return null;
    }
  });

  const [isVerified, setIsVerified] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user")) || null;
<<<<<<< HEAD
      const token = localStorage.getItem("token");
      return Boolean(token && user && typeof user === "object" && user.role && user.isVerified);
=======
      return user?.isVerified || false;
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    } catch {
      return false;
    }
  });

  const login = (data) => {
<<<<<<< HEAD
    if (!data?.token || !data?.user || typeof data.user !== "object" || !data.user.role) {
      throw new Error("Login response is missing a valid user session.");
    }
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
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
