import { useAppStore } from '../store/appStore';
import { useTranslation } from '../i18n';

export const useLanguage = () => {
  const language = useAppStore((state) => state.language);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const { t } = useTranslation();
  
  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'zh' : 'en');
  };
  
  return {
    language,
    setLanguage,
    toggleLanguage,
    t,
    isChinese: language === 'zh',
    isEnglish: language === 'en',
  };
};
