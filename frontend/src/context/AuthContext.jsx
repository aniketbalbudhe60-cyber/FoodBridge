import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authApi } from "../services/api";

const AuthContext = createContext(null);

export function getDashboardPathForRole(role) {
  switch (role) {
    case "DONOR":
      return "/dashboard/donor";
    case "NGO":
      return "/dashboard/ngo";
    case "VOLUNTEER":
      return "/dashboard/volunteer";
    case "RECEIVER":
      return "/dashboard/receiver";
    case "ADMIN":
      return "/dashboard/admin";
    default:
      return "/";
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    const token = localStorage.getItem("foodbridge_token");
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await authApi.me();
      setUser(profile);
    } catch {
      localStorage.removeItem("foodbridge_token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const login = async (email, password) => {
    const data = await authApi.login({ email, password });
    localStorage.setItem("foodbridge_token", data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    return authApi.register(payload);
  };

  const logout = () => {
    localStorage.removeItem("foodbridge_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser: loadCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
