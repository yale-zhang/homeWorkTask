import { useAppStore } from '../store/appStore';

export const useUser = () => {
  const currentUser = useAppStore((state) => state.currentUser);
  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const login = useAppStore((state) => state.login);
  const logout = useAppStore((state) => state.logout);
  const isLoading = useAppStore((state) => state.isLoading);
  
  return {
    currentUser,
    isAuthenticated: !!currentUser,
    login,
    logout,
    isLoading,
  };
};

export const useAuth = () => useUser();
