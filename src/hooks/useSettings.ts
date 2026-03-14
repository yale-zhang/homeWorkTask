import { useAppStore } from '../store/appStore';

export const useSettings = () => {
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const loadSettings = useAppStore((state) => state.loadSettings);
  
  return {
    settings,
    updateSettings,
    loadSettings,
  };
};
