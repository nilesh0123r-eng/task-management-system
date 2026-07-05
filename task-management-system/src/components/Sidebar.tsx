import React from 'react';
import { 
  LayoutDashboard, 
  CheckSquare, 
  Calendar as CalendarIcon, 
  BarChart3, 
  Sparkles, 
  Archive, 
  LogOut, 
  Layers,
  TrendingUp
} from 'lucide-react';
import { UserProfile } from '../api';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: UserProfile | null;
  onLogout: () => void;
  completedTasksCount: number;
  totalTasksCount: number;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  user,
  onLogout,
  completedTasksCount,
  totalTasksCount
}: SidebarProps) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'My Tasks', icon: CheckSquare },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'ai', label: 'AI Planner', icon: Sparkles },
    { id: 'archive', label: 'Archive', icon: Archive },
  ];

  const workspaces = [
    { name: 'Product Launch', color: 'bg-blue-500' },
    { name: 'Marketing CRM', color: 'bg-emerald-500' },
    { name: 'Design Audit', color: 'bg-amber-500' },
  ];

  const completionRate = totalTasksCount > 0 
    ? Math.round((completedTasksCount / totalTasksCount) * 100) 
    : 100;

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-full select-none" id="sidebar-aside">
      {/* Brand Header */}
      <div className="p-6 flex items-center gap-3 border-b border-slate-50" id="sidebar-header">
        <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-extrabold shadow-md shadow-indigo-200">
          Z
        </div>
        <div className="flex flex-col">
          <span className="font-extrabold text-xl tracking-tight text-slate-900">Zenith</span>
          <span className="text-[10px] text-indigo-600 font-semibold uppercase tracking-wider">Workspace Client</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto" id="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700 shadow-sm'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
              id={`nav-btn-${item.id}`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
              <span>{item.label}</span>
              {item.id === 'ai' && (
                <span className="ml-auto text-[9px] bg-indigo-600 text-white px-1.5 py-0.5 rounded-full uppercase tracking-wider font-extrabold animate-pulse">
                  API
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Workspaces List */}
      <div className="px-6 py-4 border-t border-slate-100" id="sidebar-workspaces">
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5" />
          <span>Workspaces</span>
        </div>
        <div className="space-y-3">
          {workspaces.map((ws) => (
            <div key={ws.name} className="flex items-center gap-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer transition-colors">
              <span className={`w-2 h-2 rounded-full ${ws.color}`} />
              <span>{ws.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Pro Plan/Efficiency Progress Bar Card */}
      <div className="p-4 border-t border-slate-100 bg-slate-50" id="sidebar-progress-card">
        <div className="bg-slate-900 rounded-2xl p-4 text-white shadow-lg shadow-slate-900/10">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-wider">Premium Plan</p>
            <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <p className="text-sm font-bold">Workspace Efficiency</p>
          <div className="mt-3.5">
            <div className="flex justify-between text-[11px] mb-1 font-medium text-slate-300">
              <span>Task Completion Rate</span>
              <span className="font-bold text-white">{completionRate}%</span>
            </div>
            <div className="bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-gradient-to-r from-indigo-500 to-indigo-400 h-full rounded-full transition-all duration-500" 
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Profile & Logout */}
      {user && (
        <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-white" id="sidebar-user-footer">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 font-extrabold text-sm flex-shrink-0 select-none">
              {user.name.substring(0, 2).toUpperCase()}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-slate-800 truncate leading-none mb-0.5">{user.name}</span>
              <span className="text-[10px] text-slate-400 truncate leading-none">{user.email}</span>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            title="Log Out"
            id="btn-logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      )}
    </aside>
  );
}
