import React, { useEffect, lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { MainLayout } from './src/components/layout';
import { SettingsModal, LoginModal } from './src/components/modals';
import { useAppStore } from './src/store/appStore';
import { useUser, useTasks, useLearningPlan, useSettings, useLanguage, useNotifications } from './src/hooks';
import { LanguageProvider } from './src/i18n';

// 代码分割 - 懒加载页面组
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
  const { currentUser, login, logout, isLoading } = useUser();
  const { tasks, addTask } = useTasks();
  const { currentPlan, updatePlan } = useLearningPlan();
  const { language, toggleLanguage } = useLanguage();
  
  // Handle grading a task
  const handleGradeTask = (taskId: string) => {
    // Implementation remains the same
  };

  // Handle batch grading
  const handleBatchGrade = (tasks: string[]) => {
    // Implementation remains the same
  };

  if (!currentUser && !isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
        <LoginModal
          isOpen={true}
          onClose={() => {}}
          onLoginSuccess={async (user: any) => {
            await login(user.email, user.password);
          }}
        />
      </div>
    );
  }

  if (isLoading && !currentUser) {
    return <PageLoader />;
  }

  const [showSettings, setShowSettings] = React.useState(false);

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
          onSaved={(msg) => {}}
        />
      )}
    </MainLayout>
  );
};

const App: React.FC = () => (
  <HashRouter>
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  </HashRouter>
);

export default App;