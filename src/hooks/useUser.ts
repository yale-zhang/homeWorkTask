import { useAppStore } from '../store/appStore';

export const useUser = () => {
  const currentUser = useAppStore((state) => state.currentUser);
  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const login = useAppStore((state) => state.login);
  const logout = useAppStore((state) => state.logout);
  const isLoading = useAppStore((state) => state.isLoading);
  const loadUserData = useAppStore((state) => state.loadUserData);

  return {
    currentUser,
    isAuthenticated: !!currentUser,
    login,
    logout,
    isLoading,
    setCurrentUser,
    loadUserData,
  };
};

export const useAuth = () => useUser();
