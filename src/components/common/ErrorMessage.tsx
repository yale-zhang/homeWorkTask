import React from 'react';
import { AlertCircle, XCircle, Info, AlertTriangle } from 'lucide-react';

interface ErrorMessageProps {
  message: string;
  type?: 'error' | 'warning' | 'info' | 'success';
  onClose?: () => void;
  showIcon?: boolean;
  className?: string;
}

/**
 * 统一错误消息组件
 * 
 * 用于显示各种类型的消息（错误、警告、信息、成功）
 */
const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  type = 'error',
  onClose,
  showIcon = true,
  className = '',
}) => {
  const config = {
    error: {
      icon: XCircle,
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      textColor: 'text-red-800',
      iconColor: 'text-red-500',
    },
    warning: {
      icon: AlertTriangle,
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      textColor: 'text-amber-800',
      iconColor: 'text-amber-500',
    },
    info: {
      icon: Info,
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      textColor: 'text-blue-800',
      iconColor: 'text-blue-500',
    },
    success: {
      icon: AlertCircle,
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      textColor: 'text-green-800',
      iconColor: 'text-green-500',
    },
  };

  const { icon: Icon, bgColor, borderColor, textColor, iconColor } = config[type];

  return (
    <div
      className={`${bgColor} ${borderColor} border rounded-xl p-4 flex items-start gap-3 ${className}`}
      role="alert"
    >
      {showIcon && (
        <Icon className={`${iconColor} flex-shrink-0 mt-0.5`} size={20} />
      )}
      
      <div className="flex-1">
        <p className={`${textColor} text-sm font-medium`}>{message}</p>
      </div>

      {onClose && (
        <button
          onClick={onClose}
          className={`${textColor} hover:opacity-75 transition-opacity p-1`}
          aria-label="关闭"
        >
          <XCircle size={18} />
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;
