import { useAppStore } from '../store/appStore';

export const useLanguage = () => {
  const language = useAppStore((state) => state.language);
  const setLanguage = useAppStore((state) => state.setLanguage);
  
  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'zh' : 'en');
  };
  
  return {
    language,
    setLanguage,
    toggleLanguage,
  };
};