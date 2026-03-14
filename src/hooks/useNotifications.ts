import { useAppStore } from '../store/appStore';

export const useNotifications = () => {
  const notifications = useAppStore((state) => state.notifications);
  const addNotification = useAppStore((state) => state.addNotification);
  const removeNotification = useAppStore((state) => state.removeNotification);
  
  const addSuccess = (message: string) => addNotification(message, 'success');
  const addError = (message: string) => addNotification(message, 'error');
  const addInfo = (message: string) => addNotification(message, 'info');
  
  const clearAll = () => {
    notifications.forEach((n) => removeNotification(n.id));
  };
  
  return {
    notifications,
    addNotification,
    addSuccess,
    addError,
    addInfo,
    removeNotification,
    clearAll,
    hasNotifications: notifications.length > 0,
    unreadCount: notifications.length,
  };
};
