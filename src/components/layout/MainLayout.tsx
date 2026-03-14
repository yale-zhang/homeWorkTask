import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { UserProfile } from '../../types';

interface MainLayoutProps {
  children: React.ReactNode;
  user: UserProfile | null;
  onSettingsClick: () => void;
  onLogout: () => void;
  onLanguageToggle: () => void;
  currentLanguage: string;
}

const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  user,
  onSettingsClick,
  onLogout,
  onLanguageToggle,
  currentLanguage,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar isOpen={sidebarOpen} />
      
      <div className="flex-1 flex flex-col">
        <Header
          user={user}
          onSettingsClick={onSettingsClick}
          onLogout={onLogout}
          onLanguageToggle={onLanguageToggle}
          currentLanguage={currentLanguage}
        />
        
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
