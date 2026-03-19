import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Inbox, ScanLine, BookOpen, BarChart3, GraduationCap } from 'lucide-react';
import { useTranslation } from '../../i18n'; // 添加国际化导入

interface SidebarItemProps {
  icon: React.ElementType;
  label: string;
  path: string;
  active: boolean;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ icon: Icon, label, path, active }) => (
  <Link
    to={path}
    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
      active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-500 hover:bg-slate-100'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </Link>
);

interface SidebarProps {
  isOpen?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen = true }) => {
  const location = useLocation();
  const { t } = useTranslation(); // 使用翻译钩子
  
  const menuItems = [
    { icon: LayoutDashboard, label: t('nav_dashboard'), path: '/' },
    { icon: Inbox, label: t('nav_inbox'), path: '/homework' },
    { icon: ScanLine, label: t('nav_scanner'), path: '/scanner' },
    { icon: BookOpen, label: t('nav_learning'), path: '/learning' },
    { icon: BarChart3, label: t('nav_reports'), path: '/reports' },
    { icon: GraduationCap, label: t('nav_exams'), path: '/exam' },
  ];

  if (!isOpen) return null;

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-screen p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-black text-indigo-600">IntelliTask</h1>
        <p className="text-xs text-slate-500 mt-1">AI-Powered Learning</p>
      </div>
      
      <nav className="space-y-2">
        {menuItems.map((item) => (
          <SidebarItem
            key={item.path}
            icon={item.icon}
            label={item.label}
            path={item.path}
            active={location.pathname === item.path}
          />
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
