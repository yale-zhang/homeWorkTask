/**
 * 统一错误类
 * 
 * 所有 API 错误都转换为该格式，便于前端统一处理
 */
export class ApiError extends Error {
  status: number;
  code: string;
  path?: string;
  details?: string;
  timestamp?: string;

  constructor(
    status: number,
    code: string,
    message: string,
    path?: string,
    details?: string,
    timestamp?: string
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.path = path;
    this.details = details;
    this.timestamp = timestamp;

    // 保持正确的原型链
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  /**
   * 从响应创建错误
   */
  static async fromResponse(response: Response): Promise<ApiError> {
    let data: any = {};
    
    try {
      data = await response.json();
    } catch (e) {
      // 响应不是 JSON
    }

    return new ApiError(
      response.status,
      data.code || 'UNKNOWN_ERROR',
      data.message || '请求失败',
      data.path,
      data.details,
      data.timestamp
    );
  }

  /**
   * 判断是否为用户错误（需要用户操作）
   */
  isUserError(): boolean {
    return [400, 401, 403, 404].includes(this.status);
  }

  /**
   * 判断是否为网络错误
   */
  isNetworkError(): boolean {
    return this.status === 0 || this.status >= 500;
  }

  /**
   * 判断是否为权限错误
   */
  isAuthError(): boolean {
    return [401, 403].includes(this.status);
  }

  /**
   * 获取用户友好的错误消息
   */
  getUserMessage(): string {
    const messages: Record<string, string> = {
      BAD_CREDENTIALS: '用户名或密码错误',
      TOKEN_EXPIRED: '登录已过期，请重新登录',
      TOKEN_INVALID: '登录无效，请重新登录',
      ACCOUNT_DISABLED: '账户已被禁用，请联系管理员',
      ACCOUNT_LOCKED: '账户已被锁定，请稍后再试',
      ACCESS_DENIED: '权限不足，无法访问该资源',
      RESOURCE_NOT_FOUND: '请求的资源不存在',
      VALIDATION_ERROR: '请求参数有误，请检查后重试',
      BUSINESS_ERROR: '操作失败，请稍后再试',
      INTERNAL_SERVER_ERROR: '服务器错误，请稍后再试',
      NETWORK_ERROR: '网络连接失败，请检查网络后重试',
      TIMEOUT_ERROR: '请求超时，请稍后再试',
    };

    const baseMessage = messages[this.code] || this.message || '发生未知错误';
    if (this.details) {
      return `${baseMessage}：${this.details}`;
    }
    return baseMessage;
  }
}

/**
 * 网络错误类
 */
export class NetworkError extends ApiError {
  constructor(message: string = '网络连接失败') {
    super(0, 'NETWORK_ERROR', message);
    this.name = 'NetworkError';
  }
}

/**
 * 超时错误类
 */
export class TimeoutError extends ApiError {
  constructor(message: string = '请求超时') {
    super(0, 'TIMEOUT_ERROR', message);
    this.name = 'TimeoutError';
  }
}

/**
 * 处理 API 错误
 */
export function handleApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof TypeError && error.message.includes('fetch')) {
    return new NetworkError('网络连接失败，请检查网络后重试');
  }

  if (error instanceof Error) {
    return new ApiError(
      0,
      'UNKNOWN_ERROR',
      error.message || '发生未知错误'
    );
  }

  return new ApiError(
    0,
    'UNKNOWN_ERROR',
    '发生未知错误'
  );
}

/**
 * 显示错误通知
 */
export function showErrorNotification(error: unknown, notifyFn?: (msg: string, type?: string) => void) {
  const apiError = handleApiError(error);
  const message = apiError.getUserMessage();
  
  if (notifyFn) {
    notifyFn(message, 'error');
  } else {
    console.error('API Error:', apiError);
    alert(message);
  }
  
  return apiError;
}
