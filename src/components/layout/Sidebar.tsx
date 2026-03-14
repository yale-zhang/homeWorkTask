import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Inbox, ScanLine, BookOpen, BarChart3, GraduationCap } from 'lucide-react';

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
  
  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { icon: Inbox, label: 'Homework Inbox', path: '/homework' },
    { icon: ScanLine, label: 'Scanner', path: '/scanner' },
    { icon: BookOpen, label: 'Learning Hub', path: '/learning' },
    { icon: BarChart3, label: 'Reports', path: '/reports' },
    { icon: GraduationCap, label: 'Exam Center', path: '/exam' },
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
