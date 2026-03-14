import { useAppStore } from '../store/appStore';
import { LearningPlan } from '../types';

export const useLearningPlan = () => {
  const currentPlan = useAppStore((state) => state.currentPlan);
  const updatePlan = useAppStore((state) => state.updatePlan);
  const setCurrentPlan = useAppStore((state) => state.setCurrentPlan);
  
  const hasActivePlan = !!currentPlan;
  const progress = currentPlan?.tasks?.length || 0;
  const completedTasks = currentPlan?.tasks?.filter((t) => t.completed)?.length || 0;
  const completionRate = progress > 0 ? (completedTasks / progress) * 100 : 0;
  
  return {
    currentPlan,
    hasActivePlan,
    progress,
    completedTasks,
    completionRate,
    updatePlan,
    setCurrentPlan,
  };
};

export const usePlan = () => useLearningPlan();
