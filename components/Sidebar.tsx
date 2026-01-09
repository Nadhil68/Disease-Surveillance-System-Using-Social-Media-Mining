import React from 'react';
import { LayoutDashboard, Radio, BarChart3, Settings, ShieldAlert, FileText, LogOut, Lock } from 'lucide-react';
import { User } from '../types';

interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  onLogout: () => void;
  user: User | null;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setCurrentView, onLogout, user }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'surveillance', label: 'Live Surveillance', icon: Radio },
    { id: 'analytics', label: 'Analytics & Models', icon: BarChart3 },
    { id: 'reports', label: 'AI Reports', icon: FileText },
  ];

  const getRoleBadgeColor = (role?: string) => {
      switch(role) {
          case 'Admin': return 'bg-purple-100 text-purple-700 border-purple-200';
          case 'Analyst': return 'bg-blue-100 text-blue-700 border-blue-200';
          case 'Viewer': return 'bg-slate-100 text-slate-600 border-slate-200';
          default: return 'bg-slate-100 text-slate-600';
      }
  };

  return (
    <aside className="w-64 bg-slate-900 text-white flex flex-col h-screen fixed left-0 top-0 border-r border-slate-800 z-50">
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shrink-0 mt-1">
                <ShieldAlert className="text-white w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight leading-snug">Disease Surveillance System</h1>
              <p className="text-[10px] text-blue-400 font-medium leading-none mt-1">Using Social Media Mining</p>
            </div>
        </div>
      </div>
      
      {/* User Profile Summary */}
      <div className="px-6 py-4 bg-slate-800/50 border-b border-slate-800">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-700 border border-slate-600 overflow-hidden">
                <img src={user?.avatar || "https://picsum.photos/100/100"} alt="User" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name || 'User'}</p>
                <div className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${getRoleBadgeColor(user?.role)}`}>
                    {user?.role || 'Guest'}
                </div>
            </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                active 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon size={18} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-2">
        {user?.role === 'Admin' ? (
             <button 
                onClick={() => setCurrentView('settings')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                    currentView === 'settings'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
            >
                <Settings size={18} />
                System Config
            </button>
        ) : (
            <div className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-slate-600 cursor-not-allowed">
                <Lock size={18} />
                System Config
            </div>
        )}
       
        <button 
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-900/20 transition-all"
        >
          <LogOut size={18} />
          Sign Out
        </button>
        <div className="mt-4 px-4 pb-2">
            <div className="text-[10px] text-slate-500 text-center">
                v1.0.0 | Based on Paper by Karthik K et al.
            </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;