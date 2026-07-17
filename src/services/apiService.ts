import { HomeworkTask, LearningPlan, UserProfile, AppSettings, GradingResult, Exercise, ExerciseAttempt, Question, UserProficiency, MistakeBookItem, ExerciseReport } from '../types';
import { ApiError, NetworkError, TimeoutError } from './errorHandler';

const API_BASE = ((import.meta as any).env?.VITE_API_BASE as string) || '/api';
const API_ROOT = API_BASE.replace(/\/$/, '');
const API_V1 = `${API_ROOT}/v1`;

// 请求超时时间（毫秒）— AI 接口可能需要较长时间
const REQUEST_TIMEOUT = 300000;

const ACCESS_TOKEN_KEY = 'intellitask_access_token';
const REFRESH_TOKEN_KEY = 'intellitask_refresh_token';
const CURRENT_USER_ID_KEY = 'intellitask_current_uid';

const LocalDB = {
  get: <T>(key: string, defaultValue: T): T => {
    try {
      const data = localStorage.getItem(`ldb_${key}`);
      return data ? JSON.parse(data) : defaultValue;
    } catch {
      return defaultValue;
    }
  },
  set: (key: string, value: any) => localStorage.setItem(`ldb_${key}`, JSON.stringify(value))
};

const getAccessToken = () => localStorage.getItem(ACCESS_TOKEN_KEY) || '';
const setTokens = (accessToken: string, refreshToken?: string) => {
  if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
};

const getAuthHeaders = () => {
  const token = getAccessToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  } as Record<string, string>;
};

async function handleJson<T>(response: Response, context: string): Promise<T> {
  if (!response.ok) {
    // 从响应创建统一的错误对象
    const error = await ApiError.fromResponse(response);
    console.error(`API Error [${context}]:`, {
      status: error.status,
      code: error.code,
      message: error.message,
    });
    throw error;
  }
  return response.json() as Promise<T>;
}

const clearTokens = () => {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
};

/**
 * 底层 fetch，只做超时和基础错误处理
 */
async function _doFetch(
  url: string,
  options: RequestInit = {},
  timeout: number = REQUEST_TIMEOUT
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new TimeoutError('请求超时，请稍后再试');
    }
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new NetworkError('网络连接失败，请检查网络后重试');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

/**
 * 带超时的 fetch 封装，支持 401 自动刷新 token
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeout: number = REQUEST_TIMEOUT
): Promise<Response> {
  const response = await _doFetch(url, options, timeout);

  // 非 401 直接返回
  if (response.status !== 401) {
    return response;
  }

  // 认证相关接口（login/register/refresh）的 401 直接返回，不做自动刷新
  if (url.includes('/auth/')) {
    return response;
  }

  // 401 处理：尝试刷新 token
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refreshToken) {
    clearTokens();
    throw new ApiError(401, 'TOKEN_EXPIRED', '登录已过期，请重新登录');
  }

  // 正在刷新中，排队等待
  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      refreshSubscribers.push((newToken: string) => {
        const newOptions = {
          ...options,
          headers: {
            ...options.headers,
            'Authorization': `Bearer ${newToken}`,
          },
        };
        _doFetch(url, newOptions, timeout).then(resolve).catch(reject);
      });
    });
  }

  isRefreshing = true;

  try {
    const refreshResponse = await _doFetch(`${API_V1}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!refreshResponse.ok) {
      clearTokens();
      localStorage.clear();
      window.location.reload();
      throw new ApiError(401, 'TOKEN_EXPIRED', '登录已过期，请重新登录');
    }

    const refreshData = await refreshResponse.json();
    const payload = refreshData.data || refreshData;
    setTokens(payload.accessToken, payload.refreshToken);

    // 通知所有等待的请求
    refreshSubscribers.forEach((cb) => cb(payload.accessToken));
    refreshSubscribers = [];

    // 重试原请求
    const newOptions = {
      ...options,
      headers: {
        ...options.headers,
        'Authorization': `Bearer ${payload.accessToken}`,
      },
    };
    return _doFetch(url, newOptions, timeout);
  } catch (error) {
    clearTokens();
    localStorage.clear();
    window.location.reload();
    throw error;
  } finally {
    isRefreshing = false;
    refreshSubscribers = [];
  }
}

function toUserProfile(user: any): UserProfile {
  return {
    id: user.id,
    nickname: user.nickname || user.username || 'Student',
    avatar: user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.nickname || user.username || 'Student')}&background=6366f1&color=fff`,
    grade: user.grade || 'Grade 10',
    school: user.school
  };
}

function toHomeworkTask(dto: any): HomeworkTask {
  let result: GradingResult | undefined;
  if (dto.result) {
    try { result = typeof dto.result === 'string' ? JSON.parse(dto.result) : dto.result; } catch { result = undefined; }
  }
  return {
    id: dto.id,
    title: dto.title || 'Untitled Task',
    source: dto.source || 'Unknown',
    subject: dto.subject || 'Homework',
    category: dto.category,
    content: dto.content || '',
    deadline: dto.deadline || '',
    status: dto.status,
    timestamp: dto.timestamp ? new Date(dto.timestamp).getTime() : Date.now(),
    submissionImage: dto.submissionImage || dto.submission_image,
    result
  };
}

function toExercise(dto: any): Exercise {
  let questions: Question[] = [];
  try { questions = dto.questions ? (typeof dto.questions === 'string' ? JSON.parse(dto.questions) : dto.questions) : []; } catch { questions = []; }
  return {
    id: dto.id,
    learningPlanId: dto.learningPlanId || dto.learning_plan_id,
    taskId: dto.taskId || dto.task_id,
    title: dto.title || 'Exercise',
    subject: dto.subject || '',
    description: dto.description || '',
    questions,
    createdAt: dto.createdAt ? new Date(dto.createdAt).getTime() : (dto.created_at ? new Date(dto.created_at).getTime() : Date.now())
  };
}

function toAttempt(dto: any): ExerciseAttempt {
  let answers: Record<string, string> = {};
  try { answers = dto.answers ? (typeof dto.answers === 'string' ? JSON.parse(dto.answers) : dto.answers) : {}; } catch { answers = {}; }
  let aiFeedback: Record<string, any> | undefined;
  try { aiFeedback = dto.aiFeedback || dto.ai_feedback ? (typeof (dto.aiFeedback || dto.ai_feedback) === 'string' ? JSON.parse(dto.aiFeedback || dto.ai_feedback) : (dto.aiFeedback || dto.ai_feedback)) : undefined; } catch { aiFeedback = undefined; }
  return {
    id: dto.id,
    exerciseId: dto.exerciseId || dto.exercise_id,
    answers,
    score: dto.score ?? 0,
    totalScore: dto.totalScore ?? dto.total_score ?? 0,
    durationSec: dto.durationSec ?? dto.duration_sec ?? 0,
    aiFeedback,
    createdAt: dto.createdAt ? new Date(dto.createdAt).getTime() : (dto.created_at ? new Date(dto.created_at).getTime() : Date.now())
  };
}

function toProficiency(dto: any): UserProficiency {
  return {
    id: dto.id,
    userId: dto.userId || dto.user_id,
    knowledgePoint: dto.knowledgePoint || dto.knowledge_point,
    proficiencyScore: dto.proficiencyScore ?? dto.proficiency_score ?? 50,
    attemptCount: dto.attemptCount ?? dto.attempt_count ?? 0,
    lastUpdated: dto.lastUpdated ? new Date(dto.lastUpdated).getTime() : (dto.last_updated ? new Date(dto.last_updated).getTime() : Date.now())
  };
}

function toMistakeBookItem(dto: any): MistakeBookItem {
  return {
    id: dto.id,
    userId: dto.userId || dto.user_id,
    exerciseId: dto.exerciseId || dto.exercise_id,
    questionId: dto.questionId || dto.question_id,
    questionSnapshot: dto.questionSnapshot || dto.question_snapshot,
    userAnswer: dto.userAnswer || dto.user_answer,
    correctAnswer: dto.correctAnswer || dto.correct_answer,
    explanation: dto.explanation,
    knowledgePoint: dto.knowledgePoint || dto.knowledge_point,
    mistakeCount: dto.mistakeCount ?? dto.mistake_count ?? 1,
    lastAttemptAt: dto.lastAttemptAt ? new Date(dto.lastAttemptAt).getTime() : (dto.last_attempt_at ? new Date(dto.last_attempt_at).getTime() : Date.now()),
    mastered: dto.mastered ?? dto.is_mastered ?? false
  };
}

function toLearningPlan(dto: any): LearningPlan {
  let tasks = [];
  try { tasks = dto.tasks ? (typeof dto.tasks === 'string' ? JSON.parse(dto.tasks) : dto.tasks) : []; } catch { tasks = []; }
  return {
    id: dto.id,
    focusArea: dto.focusArea || dto.focus_area,
    deepAnalysis: dto.deepAnalysis || dto.deep_analysis,
    tasks,
    createdAt: dto.createdAt ? new Date(dto.createdAt).getTime() : (dto.created_at ? new Date(dto.created_at).getTime() : Date.now()),
    sourceTaskId: dto.sourceTaskId || dto.source_task_id,
    sourceTaskTitle: dto.sourceTaskTitle || dto.source_task_title,
    sourceTaskSubject: dto.sourceTaskSubject || dto.source_task_subject
  };
}

export const apiService = {
  async login(email: string, password: string): Promise<UserProfile> {
    const response = await fetchWithTimeout(`${API_V1}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: email, password })
    });
    const data = await handleJson<any>(response, 'login');
    const payload = data.data || data;
    setTokens(payload.accessToken, payload.refreshToken);

    const user = toUserProfile(payload.user || {});
    localStorage.setItem(CURRENT_USER_ID_KEY, user.id);

    const users = LocalDB.get<UserProfile[]>('users', []);
    LocalDB.set('users', [user, ...users.filter(u => u.id !== user.id)]);

    // Ensure user profile exists in backend
    try { await this.syncUser(user); } catch { /* ignore */ }
    return user;
  },

  async register(email: string, password: string): Promise<UserProfile> {
    const username = email;
    const nickname = email.split('@')[0];
    const response = await fetchWithTimeout(`${API_V1}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, email, nickname, grade: 'Grade 10' })
    });
    const data = await handleJson<any>(response, 'register');
    const payload = data.data || data;
    setTokens(payload.accessToken, payload.refreshToken);

    const user = toUserProfile(payload.user || { username, nickname, grade: 'Grade 10' });
    localStorage.setItem(CURRENT_USER_ID_KEY, user.id);

    const users = LocalDB.get<UserProfile[]>('users', []);
    LocalDB.set('users', [user, ...users.filter(u => u.id !== user.id)]);

    try { await this.syncUser(user); } catch { /* ignore */ }
    return user;
  },

  async fetchUsers(): Promise<UserProfile[]> {
    return LocalDB.get('users', []);
  },

  async getUser(id: string): Promise<UserProfile | null> {
    const users = LocalDB.get<UserProfile[]>('users', []);
    return users.find(u => u.id === id) || null;
  },

  async verifyCredentials(email: string, pass: string): Promise<UserProfile | null> {
    try {
      return await this.login(email, pass);
    } catch {
      return null;
    }
  },

  async syncUser(user: UserProfile): Promise<void> {
    const users = LocalDB.get<UserProfile[]>('users', []);
    LocalDB.set('users', [user, ...users.filter(u => u.id !== user.id)]);

    const response = await fetchWithTimeout(`${API_V1}/user_profiles`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        id: user.id,
        nickname: user.nickname,
        avatar: user.avatar,
        grade: user.grade,
        school: user.school
      })
    });
    await handleJson<any>(response, 'syncUser');
  },

  async getTasks(userId: string): Promise<HomeworkTask[]> {
    const response = await fetchWithTimeout(`${API_V1}/homework_tasks?user_id=${encodeURIComponent(userId)}`, {
      headers: getAuthHeaders()
    });
    const data = await handleJson<any>(response, 'getTasks');
    const payload = data.data || data;
    const mapped = Array.isArray(payload) ? payload.map(toHomeworkTask) : [];
    LocalDB.set(`tasks_${userId}`, mapped);
    return mapped;
  },

  async upsertTask(userId: string, task: HomeworkTask): Promise<void> {
    const payload = {
      id: task.id,
      userId,
      title: task.title,
      subject: task.subject,
      category: task.category,
      status: task.status,
      content: task.content,
      deadline: task.deadline,
      source: task.source,
      submissionImage: task.submissionImage || null,
      result: task.result ? JSON.stringify(task.result) : null,
      timestamp: new Date(task.timestamp).toISOString()
    };

    const response = await fetchWithTimeout(`${API_V1}/homework_tasks`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    await handleJson<any>(response, 'upsertTask');
  },

  async getPlan(userId: string, taskId?: string): Promise<LearningPlan | null> {
    if (taskId) {
      const response = await fetchWithTimeout(`${API_V1}/learning_plans?source_task_id=${encodeURIComponent(taskId)}`, {
        headers: getAuthHeaders()
      });
      const data = await handleJson<any>(response, 'getPlanByTask');
      const payload = data.data || data;
      return payload ? toLearningPlan(payload) : null;
    }

    const response = await fetchWithTimeout(`${API_V1}/learning_plans/user/${encodeURIComponent(userId)}`, {
      headers: getAuthHeaders()
    });
    const data = await handleJson<any>(response, 'getPlanByUser');
    const payload = data.data || data;
    if (!Array.isArray(payload) || payload.length === 0) return null;

    const sorted = [...payload].sort((a, b) => {
      const aTime = new Date(a.createdAt || a.created_at).getTime();
      const bTime = new Date(b.createdAt || b.created_at).getTime();
      return bTime - aTime;
    });

    return toLearningPlan(sorted[0]);
  },

  async savePlan(userId: string, plan: LearningPlan): Promise<void> {
    const payload = {
      id: plan.id,
      userId,
      sourceTaskId: plan.sourceTaskId,
      focusArea: plan.focusArea,
      deepAnalysis: plan.deepAnalysis,
      tasks: JSON.stringify(plan.tasks || []),
      createdAt: new Date(plan.createdAt).toISOString(),
      sourceTaskTitle: plan.sourceTaskTitle,
      sourceTaskSubject: plan.sourceTaskSubject
    };

    const response = await fetchWithTimeout(`${API_V1}/learning_plans`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    await handleJson<any>(response, 'savePlan');
  },

  async getCloudSettings(userId: string): Promise<AppSettings | null> {
    const response = await fetchWithTimeout(`${API_V1}/app_settings?id=${encodeURIComponent(userId)}`, {
      headers: getAuthHeaders()
    });
    const data = await handleJson<any>(response, 'getCloudSettings');
    const payload = data.data || data;
    if (!payload || !payload.settings) return null;
    try { return JSON.parse(payload.settings); } catch { return null; }
  },

  async saveCloudSettings(userId: string, settings: AppSettings): Promise<void> {
    const response = await fetchWithTimeout(`${API_V1}/app_settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ id: userId, settings: JSON.stringify(settings) })
    });
    await handleJson<any>(response, 'saveCloudSettings');
  },

  async extractHomeworkFromMessage(message: string, lang: 'en' | 'zh' = 'zh') {
    const body = new URLSearchParams({ message, lang });
    const response = await fetchWithTimeout(`${API_V1}/ai/extract-homework`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    const data = await handleJson<any>(response, 'extractHomeworkFromMessage');
    const payload = data.data || data;
    return typeof payload === 'string' ? JSON.parse(payload) : payload;
  },

  async extractHomeworkFromImage(imageBase64: string, lang: 'en' | 'zh' = 'zh') {
    const body = new FormData();
    body.append('imageBuffer', imageBase64);
    body.append('lang', lang);
    // FormData 必须让浏览器自动设置 Content-Type（含 boundary），不能手动设置
    const token = getAccessToken();
    const response = await fetchWithTimeout(`${API_V1}/ai/extract-homework-image`, {
      method: 'POST',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body
    });
    const data = await handleJson<any>(response, 'extractHomeworkFromImage');
    const payload = data.data || data;
    return typeof payload === 'string' ? JSON.parse(payload) : payload;
  },

  async gradeSubmission(imageBase64: string, prompt: string, lang: 'en' | 'zh' = 'zh') {
    const body = new FormData();
    body.append('imageBuffer', imageBase64);
    body.append('prompt', prompt);
    body.append('lang', lang);
    console.log(`[gradeSubmission] image size: ${imageBase64.length} chars`);
    // FormData 必须让浏览器自动设置 Content-Type（含 boundary），不能手动设置
    const token = getAccessToken();
    const response = await fetchWithTimeout(`${API_V1}/ai/grade-submission`, {
      method: 'POST',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body
    });
    const data = await handleJson<any>(response, 'gradeSubmission');
    const payload = data.data || data;
    return typeof payload === 'string' ? JSON.parse(payload) : payload;
  },

  async generatePlan(weaknesses: string[], lang: 'en' | 'zh' = 'zh') {
    const body = new URLSearchParams();
    weaknesses.forEach(w => body.append('weaknesses', w));
    body.append('lang', lang);
    const response = await fetchWithTimeout(`${API_V1}/ai/generate-plan`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    const data = await handleJson<any>(response, 'generatePlan');
    const payload = data.data || data;
    return typeof payload === 'string' ? JSON.parse(payload) : payload;
  },

  async generateExercise(userId: string, planId: string, taskId: string, knowledgePoints: string[], difficulty: string, subject: string, lang: 'en' | 'zh' = 'zh'): Promise<Exercise> {
    const query = new URLSearchParams();
    knowledgePoints.forEach(kp => query.append('knowledgePoints', kp));
    if (difficulty) query.append('difficulty', difficulty);
    if (subject) query.append('subject', subject);
    query.append('lang', lang);

    const response = await fetchWithTimeout(`${API_V1}/exercises/generate?${query.toString()}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ userId, learningPlanId: planId, taskId })
    });
    const data = await handleJson<any>(response, 'generateExercise');
    const payload = data.data || data;
    return toExercise(payload);
  },

  async getExercise(exerciseId: string): Promise<Exercise> {
    const response = await fetchWithTimeout(`${API_V1}/exercises/${encodeURIComponent(exerciseId)}`, {
      headers: getAuthHeaders()
    });
    const data = await handleJson<any>(response, 'getExercise');
    const payload = data.data || data;
    return toExercise(payload);
  },

  async getExerciseByPlanAndTask(planId: string, taskId: string): Promise<Exercise | null> {
    const response = await fetchWithTimeout(`${API_V1}/exercises?plan_id=${encodeURIComponent(planId)}&task_id=${encodeURIComponent(taskId)}`, {
      headers: getAuthHeaders()
    });
    const data = await handleJson<any>(response, 'getExerciseByPlanAndTask');
    const payload = data.data || data;
    return payload ? toExercise(payload) : null;
  },

  async submitAttempt(userId: string, exerciseId: string, answers: Record<string, string>, durationSec: number): Promise<ExerciseAttempt> {
    const response = await fetchWithTimeout(`${API_V1}/exercises/attempt`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ exerciseId, answers, durationSec })
    });
    const data = await handleJson<any>(response, 'submitAttempt');
    const payload = data.data || data;
    return toAttempt(payload);
  },

  async getProficiency(userId: string): Promise<UserProficiency[]> {
    const response = await fetchWithTimeout(`${API_V1}/proficiency/${encodeURIComponent(userId)}`, {
      headers: getAuthHeaders()
    });
    const data = await handleJson<any>(response, 'getProficiency');
    const payload = data.data || data;
    return Array.isArray(payload) ? payload.map(toProficiency) : [];
  },

  async getWeakestPoints(userId: string, limit: number = 5): Promise<UserProficiency[]> {
    const response = await fetchWithTimeout(`${API_V1}/proficiency/${encodeURIComponent(userId)}/weakest?limit=${limit}`, {
      headers: getAuthHeaders()
    });
    const data = await handleJson<any>(response, 'getWeakestPoints');
    const payload = data.data || data;
    return Array.isArray(payload) ? payload.map(toProficiency) : [];
  },

  async generateMilestoneAdvice(eventTitle: string, eventType: string, tasksSummary: string, lang: 'en' | 'zh' = 'zh') {
    const body = new URLSearchParams({ eventTitle, eventType, tasksSummary, lang });
    const response = await fetchWithTimeout(`${API_V1}/ai/milestone-advice`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    const data = await handleJson<any>(response, 'generateMilestoneAdvice');
    const payload = data.data || data;
    return typeof payload === 'string' ? payload : JSON.stringify(payload);
  },

  async getMistakeBook(userId: string): Promise<MistakeBookItem[]> {
    const response = await fetchWithTimeout(`${API_V1}/mistake-book?userId=${encodeURIComponent(userId)}`, {
      headers: getAuthHeaders()
    });
    const data = await handleJson<any>(response, 'getMistakeBook');
    const payload = data.data || data;
    return Array.isArray(payload) ? payload.map(toMistakeBookItem) : [];
  },

  async markMistakeAsMastered(itemId: string, userId: string): Promise<void> {
    const response = await fetchWithTimeout(`${API_V1}/mistake-book/${encodeURIComponent(itemId)}/master?userId=${encodeURIComponent(userId)}`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    await handleJson<any>(response, 'markMistakeAsMastered');
  },

  async generateReview(userId: string, limit: number = 10): Promise<Question[]> {
    const response = await fetchWithTimeout(`${API_V1}/mistake-book/review?userId=${encodeURIComponent(userId)}&limit=${limit}`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    const data = await handleJson<any>(response, 'generateReview');
    const payload = data.data || data;
    let questionsJson = payload.questions || payload;
    if (typeof questionsJson === 'string') {
      try { questionsJson = JSON.parse(questionsJson); } catch { questionsJson = []; }
    }
    return Array.isArray(questionsJson) ? questionsJson : [];
  },

  async getExerciseReport(userId: string, days: number = 7): Promise<ExerciseReport> {
    const response = await fetchWithTimeout(`${API_V1}/reports/exercises?userId=${encodeURIComponent(userId)}&days=${days}`, {
      headers: getAuthHeaders()
    });
    const data = await handleJson<any>(response, 'getExerciseReport');
    const payload = data.data || data;
    return {
      dailyStats: payload.dailyStats || [],
      totalExercises: payload.totalExercises ?? 0,
      totalTimeSpentMin: payload.totalTimeSpentMin ?? 0,
      averageScore: payload.averageScore ?? 0,
      mistakeRate: payload.mistakeRate ?? 0
    };
  }
};
