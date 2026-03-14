import { useAppStore } from '../store/appStore';
import { HomeworkTask } from '../types';

export const useTasks = () => {
  const tasks = useAppStore((state) => state.tasks);
  const addTask = useAppStore((state) => state.addTask);
  const updateTask = useAppStore((state) => state.updateTask);
  const getTask = useAppStore((state) => state.getTask);
  
  const pendingTasks = tasks.filter((t) => t.status === 'pending');
  const submittedTasks = tasks.filter((t) => t.status === 'submitted');
  const gradedTasks = tasks.filter((t) => t.status === 'graded');
  
  const getTasksBySubject = (subject: string) => 
    tasks.filter((t) => t.subject === subject);
  
  const getRecentTasks = (limit = 5) => 
    tasks.slice(0, limit);
  
  return {
    tasks,
    pendingTasks,
    submittedTasks,
    gradedTasks,
    addTask,
    updateTask,
    getTask,
    getTasksBySubject,
    getRecentTasks,
    totalTasks: tasks.length,
  };
};

export const useHomework = () => useTasks();
