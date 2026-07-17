import { create } from 'zustand';
import { HomeworkTask, LearningPlan, UserProfile, AppSettings, Exercise, ExerciseAttempt, MistakeBookItem } from '../types';
import { apiService } from '../services/apiService';
import { settingsService } from '../services/settingsService';

interface AppState {
  // 用户状态
  currentUser: UserProfile | null;
  setCurrentUser: (user: UserProfile | null) => void;
  
  // 任务状态
  tasks: HomeworkTask[];
  setTasks: (tasks: HomeworkTask[]) => void;
  addTask: (task: HomeworkTask) => Promise<void>;
  updateTask: (taskId: string, updates: Partial<HomeworkTask>) => void;
  getTask: (taskId: string) => HomeworkTask | undefined;
  
  // 学习计划状态
  currentPlan: LearningPlan | null;
  setCurrentPlan: (plan: LearningPlan | null) => void;
  updatePlan: (plan: LearningPlan) => void;

  // 练习状态
  currentExercise: Exercise | null;
  setCurrentExercise: (ex: Exercise | null) => void;
  exerciseAttempts: ExerciseAttempt[];
  addExerciseAttempt: (attempt: ExerciseAttempt) => void;

  // 错题本状态
  mistakeBook: MistakeBookItem[];
  setMistakeBook: (items: MistakeBookItem[]) => void;
  removeMistakeItem: (itemId: string) => void;

  // 设置状态
  settings: AppSettings;
  loadSettings: () => void;
  updateSettings: (settings: AppSettings) => Promise<void>;
  
  // UI 状态
  showSettings: boolean;
  setShowSettings: (show: boolean) => void;
  showLogin: boolean;
  setShowLogin: (show: boolean) => void;
  language: 'en' | 'zh';
  setLanguage: (lang: 'en' | 'zh') => void;
  
  // 通知状态
  notifications: Array<{ id: string; message: string; type: 'success' | 'error' | 'info' }>;
  addNotification: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeNotification: (id: string) => void;
  
  // 加载状态
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  
  // 动作
  login: (email: string, password: string) => Promise<UserProfile>;
  logout: () => void;
  loadUserData: (userId: string) => void;
}

const CURRENT_USER_ID_KEY = 'intellitask_current_uid';

export const useAppStore = create<AppState>((set, get) => ({
  // 用户状态
  currentUser: null,
  setCurrentUser: (user) => set({ currentUser: user }),
  
  // 任务状态
  tasks: [],
  setTasks: (tasks) => set({ tasks }),
  addTask: async (task) => {
    const { currentUser } = get();
    if (!currentUser) return;
    
    set((state) => ({ tasks: [task, ...state.tasks] }));
    await apiService.upsertTask(currentUser.id, task);
  },
  updateTask: (taskId, updates) => {
    set((state) => ({
      tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, ...updates } : t)),
    }));
  },
  getTask: (taskId) => get().tasks.find((t) => t.id === taskId),
  
  // 学习计划状态
  currentPlan: null,
  setCurrentPlan: (plan) => set({ currentPlan: plan }),
  updatePlan: (plan) => set({ currentPlan: plan }),

  // 练习状态
  currentExercise: null,
  setCurrentExercise: (ex) => set({ currentExercise: ex }),
  exerciseAttempts: [],
  addExerciseAttempt: (attempt) => set((state) => ({
    exerciseAttempts: [attempt, ...state.exerciseAttempts]
  })),

  // 错题本状态
  mistakeBook: [],
  setMistakeBook: (items) => set({ mistakeBook: items }),
  removeMistakeItem: (itemId) => set((state) => ({
    mistakeBook: state.mistakeBook.filter((item) => item.id !== itemId)
  })),

  // 设置状态
  settings: settingsService.getSettings(),
  loadSettings: () => {
    set({ settings: settingsService.getSettings() });
  },
  updateSettings: async (settings) => {
    const { currentUser } = get();
    settingsService.saveSettings(settings, currentUser?.id || '');
    set({ settings });
    
    if (currentUser) {
      try {
        await apiService.saveCloudSettings(currentUser.id, settings);
      } catch (err) {
        console.error('Failed to save cloud settings:', err);
      }
    }
  },
  
  // UI 状态
  showSettings: false,
  setShowSettings: (show) => set({ showSettings: show }),
  showLogin: true,
  setShowLogin: (show) => set({ showLogin: show }),
  language: (localStorage.getItem('intellitask_lang') as 'en' | 'zh') || 'zh',
  setLanguage: (lang) => {
    localStorage.setItem('intellitask_lang', lang);
    set({ language: lang });
  },
  
  // 通知状态
  notifications: [],
  addNotification: (message, type = 'info') => {
    const id = `notif_${Date.now()}`;
    set((state) => ({
      notifications: [...state.notifications, { id, message, type }],
    }));
    
    // 3 秒后自动移除
    setTimeout(() => {
      get().removeNotification(id);
    }, 3000);
  },
  removeNotification: (id) => {
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    }));
  },
  
  // 加载状态
  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),
  
  // 动作
  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const user = await apiService.login(email, password);
      set({ currentUser: user, showLogin: false, isLoading: false });
      localStorage.setItem(CURRENT_USER_ID_KEY, user.id);
      get().loadUserData(user.id);
      get().addNotification('登录成功', 'success');
      return user;
    } catch (err: any) {
      get().addNotification(err.message || '登录失败', 'error');
      set({ isLoading: false });
      throw err;
    }
  },
  logout: () => {
    set({
      currentUser: null,
      tasks: [],
      currentPlan: null,
      showLogin: true,
    });
    localStorage.removeItem(CURRENT_USER_ID_KEY);
    get().addNotification('已退出登录', 'info');
  },
  loadUserData: async (userId) => {
    set({ isLoading: true });
    try {
      const [tasks, plan] = await Promise.all([
        apiService.getTasks(userId),
        apiService.getPlan(userId),
      ]);
      set({ tasks, currentPlan: plan, isLoading: false });
    } catch (err) {
      console.error('Failed to load user data:', err);
      set({ isLoading: false });
    }
  },
}));

// 初始化用户
const initUser = () => {
  const userId = localStorage.getItem(CURRENT_USER_ID_KEY);
  if (userId) {
    apiService.getUser(userId).then((user) => {
      if (user) {
        useAppStore.getState().setCurrentUser(user);
        useAppStore.getState().loadUserData(userId);
      }
    });
  }
};

initUser();
