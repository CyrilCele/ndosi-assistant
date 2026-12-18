
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  REFRESH_TOKEN_KEY,
  clearAuthTokens,
  restoreSession,
  revokeRefreshToken,
} from "@/lib/api";

type AuthContextType = {
  isAuthenticated: boolean;
  isLoading: boolean;
  completeLogin: () => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [status, setStatus] = useState<
    "loading" | "authenticated" | "anonymous"
  >("loading");

  useEffect(() => {
    let active = true;

    async function initializeSession() {
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

      if (!refreshToken) {
        if (active) setStatus("anonymous");
        return;
      }

      try {
        await restoreSession();

        if (active) {
          setStatus("authenticated");
        }
      } catch {
        clearAuthTokens();

        if (active) {
          setStatus("anonymous");
        }
      }
    }

    void initializeSession();

    return () => {
      active = false;
    };
  }, []);

  const completeLogin = useCallback(() => {
    setStatus("authenticated");
  }, []);

  const logout = useCallback(async () => {
    try {
      await revokeRefreshToken();
    } catch {
      // Clear the local session even if the server cannot be reached.
    } finally {
      clearAuthTokens();
      setStatus("anonymous");
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    if (status === "loading") return;

    const publicRoute =
      pathname === "/login" || pathname === "/register";

    if (status === "anonymous" && !publicRoute) {
      router.replace("/login");
    } else if (status === "authenticated" && publicRoute) {
      router.replace("/");
    }
  }, [status, pathname, router]);

  const isAuthenticated = status === "authenticated";
  const isLoading = status === "loading";

  const publicRoute =
    pathname === "/login" || pathname === "/register";

  if (
    isLoading ||
    (isAuthenticated && publicRoute) ||
    (!isAuthenticated && !publicRoute)
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8fc]">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
          <p className="mt-4 text-sm text-slate-500">
            Restoring your workspace...
          </p>
        </div>
      </main>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        completeLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
