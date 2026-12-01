
import { create } from "zustand";
import type { User } from "../types/auth";

interface AuthState {
  user: User | null;
  token: string | null;
  initialized: boolean;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
  initialize: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  initialized: false,

  setAuth: (token, user) => {
    localStorage.setItem("edumotion_access_token", token);
    localStorage.setItem("edumotion_user", JSON.stringify(user));
    set({ token, user, initialized: true });
  },

  logout: () => {
    localStorage.removeItem("edumotion_access_token");
    localStorage.removeItem("edumotion_user");
    set({ token: null, user: null, initialized: true });
  },

  initialize: () => {
    const token = localStorage.getItem("edumotion_access_token");
    const savedUser = localStorage.getItem("edumotion_user");

    try {
      set({
        token,
        user: savedUser ? JSON.parse(savedUser) : null,
        initialized: true,
      });
    } catch {
      localStorage.removeItem("edumotion_user");
      localStorage.removeItem("edumotion_access_token");
      set({ token: null, user: null, initialized: true });
    }
  },
}));
