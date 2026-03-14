import React from 'react';
import { Bell, User, Settings, LogOut, Globe } from 'lucide-react';
import { UserProfile } from '../../types';

interface HeaderProps {
  user: UserProfile | null;
  onSettingsClick: () => void;
  onLogout: () => void;
  onLanguageToggle: () => void;
  currentLanguage: string;
}

const Header: React.FC<HeaderProps> = ({
  user,
  onSettingsClick,
  onLogout,
  onLanguageToggle,
  currentLanguage,
}) => {
  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <button
          onClick={onLanguageToggle}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
        >
          <Globe size={16} />
          {currentLanguage === 'zh' ? '中文' : 'English'}
        </button>
      </div>

      <div className="flex items-center gap-4">
        <button className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-lg">
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>

        {user && (
          <div className="flex items-center gap-3">
            <img
              src={user.avatar}
              alt={user.nickname}
              className="w-8 h-8 rounded-full border-2 border-white shadow-sm"
            />
            <span className="text-sm font-medium text-slate-700">{user.nickname}</span>
            
            <button
              onClick={onSettingsClick}
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
            >
              <Settings size={18} />
            </button>
            
            <button
              onClick={onLogout}
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
            >
              <LogOut size={18} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
