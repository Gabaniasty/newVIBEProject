import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type PublicUser } from "@/lib/api";

type AuthContext = {
  user: PublicUser | null;
  isLoading: boolean;
  logout: () => void;
};

const AuthContext = createContext<AuthContext>({
  user: null,
  isLoading: true,
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => api.getMe().then((r) => r.user),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const { mutate: logout } = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      queryClient.setQueryData(["me"], null);
      queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });

  return (
    <AuthContext.Provider
      value={{ user: data ?? null, isLoading, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
