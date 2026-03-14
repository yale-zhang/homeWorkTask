import React, { useEffect, lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { MainLayout } from './src/components/layout';
import { SettingsModal, LoginModal } from './src/components/modals';
import { useAppStore } from './src/store/appStore';
import { useUser, useTasks, useLearningPlan, useSettings, useLanguage, useNotifications } from './src/hooks';

// 代码分割 - 懒加载页面组件
const DashboardPage = lazy(() => import('./src/components/pages/DashboardPage'));
const HomeworkInboxPage = lazy(() => import('./src/components/pages/HomeworkInboxPage'));
const ScannerPage = lazy(() => import('./src/components/pages/ScannerPage'));
const LearningHubPage = lazy(() => import('./src/components/pages/LearningHubPage'));
const ReportsPage = lazy(() => import('./src/components/pages/ReportsPage'));
const ExamCenterPage = lazy(() => import('./src/components/pages/ExamCenterPage'));

// 加载状态组件
const PageLoader: React.FC = () => (
  <div className="flex items-center justify-center min-h-screen">
    <Loader2 className="animate-spin text-indigo-600" size={48} />
  </div>
);

const AppContent: React.FC = () => {
  // 使用 Zustand hooks
  const { currentUser, login, logout, isLoading } = useUser();
  const { tasks, addTask, updateTask } = useTasks();
  const { currentPlan, updatePlan } = useLearningPlan();
  const { settings, updateSettings } = useSettings();
  const { language, toggleLanguage } = useLanguage();
  const { addSuccess } = useNotifications();
  
  const handleGradeTask = (taskId: string) => {
    updateTask(taskId, { status: 'graded' });
  };
  
  const handleBatchGrade = (taskIds: string[]) => {
    taskIds.forEach(id => updateTask(id, { status: 'graded' }));
  };
  
  const showSettings = useAppStore((state) => state.showSettings);
  const setShowSettings = useAppStore((state) => state.setShowSettings);
  const showLogin = useAppStore((state) => state.showLogin);

  // 初始化加载
  useEffect(() => {
    // 状态已从 store 初始化
  }, []);

  const handleLoginSuccess = async (user: any) => {
    try {
      await login(user.email, user.password);
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  if (!currentUser && !isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
        <LoginModal
          isOpen={showLogin}
          onClose={() => {}}
          onLoginSuccess={handleLoginSuccess}
        />
      </div>
    );
  }

  if (isLoading && !currentUser) {
    return <PageLoader />;
  }

  return (
    <MainLayout
      user={currentUser}
      onSettingsClick={() => setShowSettings(true)}
      onLogout={logout}
      onLanguageToggle={toggleLanguage}
      currentLanguage={language}
    >
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<DashboardPage user={currentUser} tasks={tasks} />} />
          <Route path="/homework" element={<HomeworkInboxPage onNewTask={addTask} />} />
          <Route path="/scanner" element={<ScannerPage tasks={tasks} user={currentUser} onGradeTask={handleGradeTask} onBatchGrade={handleBatchGrade} />} />
          <Route path="/learning" element={<LearningHubPage tasks={tasks} savedPlan={currentPlan} onUpdatePlan={updatePlan} onAddNotification={() => {}} />} />
          <Route path="/reports" element={<ReportsPage tasks={tasks} />} />
          <Route path="/exam" element={<ExamCenterPage tasks={tasks} />} />
        </Routes>
      </Suspense>

      {showSettings && currentUser && (
        <SettingsModal
          user={currentUser}
          onClose={() => setShowSettings(false)}
          onSaved={(msg) => addSuccess(msg)}
        />
      )}
    </MainLayout>
  );
};

const App: React.FC = () => (
  <HashRouter>
    <AppContent />
  </HashRouter>
);

export default App;
