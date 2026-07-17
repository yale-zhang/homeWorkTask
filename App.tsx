import React, { useEffect, lazy, Suspense } from 'react';
import { HashRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { MainLayout } from './src/components/layout';
import { SettingsModal, LoginModal } from './src/components/modals';
import { useAppStore } from './src/store/appStore';
import { useUser, useTasks, useLearningPlan, useSettings, useLanguage, useNotifications } from './src/hooks';
import { LanguageProvider } from './src/i18n';
import { apiService } from './src/services/apiService';
import { ErrorBoundary } from './src/components/common/ErrorBoundary';
import { LearningPlan } from './src/types';

// 代码分割 - 懒加载页面组
const DashboardPage = lazy(() => import('./src/components/pages/DashboardPage'));
const HomeworkInboxPage = lazy(() => import('./src/components/pages/HomeworkInboxPage'));
const ScannerPage = lazy(() => import('./src/components/pages/ScannerPage'));
const LearningHubPage = lazy(() => import('./src/components/pages/LearningHubPage'));
const ReportsPage = lazy(() => import('./src/components/pages/ReportsPage'));
const ExamCenterPage = lazy(() => import('./src/components/pages/ExamCenterPage'));
const ExercisePage = lazy(() => import('./src/components/pages/ExercisePage'));
const MistakeBookPage = lazy(() => import('./src/components/pages/MistakeBookPage'));

// 加载状态组件
const PageLoader: React.FC = () => (
  <div className="flex items-center justify-center min-h-screen">
    <Loader2 className="animate-spin text-indigo-600" size={48} />
  </div>
);

const AppContent: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, login, logout, isLoading, setCurrentUser, loadUserData } = useUser();
  const { tasks, addTask, updateTask, getTask } = useTasks();
  const { currentPlan, updatePlan, setCurrentPlan } = useLearningPlan();
  const { language, toggleLanguage } = useLanguage();
  const { addNotification } = useNotifications();

  // Handle grading a task
  const handleGradeTask = async (taskId: string) => {
    const task = getTask(taskId);
    if (!task || !currentUser) return;
    if (!task.submissionImage) {
      addNotification(language === 'zh' ? '请先上传作业图片' : 'Please upload image first', 'error');
      return;
    }

    updateTask(taskId, { status: 'processing' });
    try {
      const result = await apiService.gradeSubmission(task.submissionImage, task.content || task.title, language as 'en' | 'zh');
      updateTask(taskId, { status: 'graded', result });
      await apiService.upsertTask(currentUser.id, { ...task, status: 'graded', result });
      addNotification(language === 'zh' ? '批改完成' : 'Grading completed', 'success');

      // 自动跳转到批改详情页
      navigate(`/scanner/${taskId}`);

      // 根据薄弱点生成学习计划
      if (result.weaknesses && result.weaknesses.length > 0) {
        try {
          const planData = await apiService.generatePlan(result.weaknesses, language as 'en' | 'zh');
          const plan: LearningPlan = {
            id: planData.id || `plan_${Date.now()}`,
            focusArea: planData.focusArea || '',
            deepAnalysis: planData.deepAnalysis || '',
            tasks: (planData.tasks || []).map((t: any) => ({
              id: t.id || `task_${Math.random().toString(36).slice(2)}`,
              title: t.title || '',
              type: ['video', 'exercise', 'reading'].includes(t.type) ? t.type : 'reading',
              description: t.description || '',
              completed: false,
              metadata: t.metadata || {},
            })),
            createdAt: Date.now(),
            sourceTaskId: taskId,
            sourceTaskTitle: task.title,
            sourceTaskSubject: task.subject,
          };
          await apiService.savePlan(currentUser.id, plan);
          setCurrentPlan(plan);
          addNotification(language === 'zh' ? '学习计划已生成' : 'Learning plan generated', 'success');
        } catch (planErr: any) {
          console.error('Failed to generate learning plan:', planErr);
          addNotification(planErr.message || (language === 'zh' ? '学习计划生成失败' : 'Failed to generate learning plan'), 'error');
        }
      }
    } catch (err: any) {
      updateTask(taskId, { status: 'pending' });
      addNotification(err.message || (language === 'zh' ? '批改失败' : 'Grading failed'), 'error');
    }
  };

  // Handle batch grading
  const handleBatchGrade = async (taskIds: string[]) => {
    if (!currentUser) return;
    for (const taskId of taskIds) {
      await handleGradeTask(taskId);
    }
  };

  const [showSettings, setShowSettings] = React.useState(false);

  const handleAuthSuccess = (user: any) => {
    setCurrentUser(user);
    loadUserData(user.id);
  };

  if (!currentUser && !isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
        <LoginModal
          isOpen={true}
          onClose={() => {}}
          onLoginSuccess={handleAuthSuccess}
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
          <Route path="/" element={
            <ErrorBoundary>
              <DashboardPage user={currentUser} tasks={tasks} />
            </ErrorBoundary>
          } />
          <Route path="/homework" element={
            <ErrorBoundary>
              <HomeworkInboxPage onNewTask={addTask} />
            </ErrorBoundary>
          } />
          <Route path="/scanner" element={
            <ErrorBoundary>
              <ScannerPage tasks={tasks} user={currentUser} onGradeTask={handleGradeTask} onBatchGrade={handleBatchGrade} />
            </ErrorBoundary>
          } />
          <Route path="/scanner/:taskId" element={
            <ErrorBoundary>
              <ScannerPage tasks={tasks} user={currentUser} onGradeTask={handleGradeTask} onBatchGrade={handleBatchGrade} />
            </ErrorBoundary>
          } />
          <Route path="/learning" element={
            <ErrorBoundary>
              <LearningHubPage tasks={tasks} savedPlan={currentPlan} onUpdatePlan={updatePlan} onAddNotification={() => {}} />
            </ErrorBoundary>
          } />
          <Route path="/reports" element={
            <ErrorBoundary>
              <ReportsPage tasks={tasks} />
            </ErrorBoundary>
          } />
          <Route path="/exam" element={
            <ErrorBoundary>
              <ExamCenterPage tasks={tasks} />
            </ErrorBoundary>
          } />
          <Route path="/exercise/:exerciseId" element={
            <ErrorBoundary>
              <ExercisePage />
            </ErrorBoundary>
          } />
          <Route path="/mistake-book" element={
            <ErrorBoundary>
              <MistakeBookPage />
            </ErrorBoundary>
          } />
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