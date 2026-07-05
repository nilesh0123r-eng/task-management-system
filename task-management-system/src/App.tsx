import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  BrainCircuit, 
  Plus, 
  Loader2, 
  X, 
  Eye, 
  EyeOff, 
  Search,
  MessageSquare,
  HelpCircle,
  TrendingUp,
  Brain
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import TasksView from './components/TasksView';
import CalendarView from './components/CalendarView';
import AISuggestionsHub from './components/AISuggestionsHub';
import { 
  request, 
  Task, 
  UserProfile, 
  AIAnalyzeResponse 
} from './api';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function App() {
  // Session / Authentication State
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  
  // Auth Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Layout Tab State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  // Global Toasts list
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Task creation Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [prefilledDate, setPrefilledDate] = useState('');
  
  // Create Form Fields
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskCategory, setTaskCategory] = useState<Task['category']>('Work');
  const [taskPriority, setTaskPriority] = useState<Task['priority']>('Medium');
  const [taskStatus, setTaskStatus] = useState<Task['status']>('Pending');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskNotes, setTaskNotes] = useState('');

  // AI NLP Spark parser inside creation Modal
  const [nlpInput, setNlpInput] = useState('');
  const [nlpLoading, setNlpLoading] = useState(false);

  // Detailed Side Drawer selected task state
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [aiTip, setAiTip] = useState('');

  // Auto-dismiss toasts helper
  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Check login on startup
  useEffect(() => {
    const token = localStorage.getItem('task_jwt_token');
    if (token) {
      request<UserProfile>('/profile')
        .then((profile) => {
          setUser(profile);
          fetchTasks();
          fetchCoachingTip();
        })
        .catch(() => {
          localStorage.removeItem('task_jwt_token');
          setUser(null);
        });
    }
  }, []);

  const fetchTasks = async () => {
    setLoadingTasks(true);
    try {
      const allTasks = await request<Task[]>('/tasks?includeArchived=true');
      setTasks(allTasks);
    } catch (err: any) {
      showToast(err.message || 'Failed loading tasks', 'error');
    } finally {
      setLoadingTasks(false);
    }
  };

  const fetchCoachingTip = async () => {
    try {
      const response = await request('/ai/suggest', { method: 'POST' });
      if (response && response.optimizationTip) {
        setAiTip(response.optimizationTip);
      }
    } catch (e) {
      // Slidely silence coaching tip errors
    }
  };

  // AUTHENTICATION OPERATIONS
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    if (authMode === 'register' && password !== confirmPassword) {
      setAuthError('Passwords do not match');
      setAuthLoading(false);
      return;
    }

    try {
      if (authMode === 'login') {
        const result = await request<{ user: UserProfile; token: string }>('/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        localStorage.setItem('task_jwt_token', result.token);
        setUser(result.user);
        showToast(`Welcome back, ${result.user.name}!`, 'success');
      } else {
        const result = await request<{ user: UserProfile; token: string }>('/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password })
        });
        localStorage.setItem('task_jwt_token', result.token);
        setUser(result.user);
        showToast('Account registered successfully!', 'success');
      }
      
      // Clear forms
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setName('');
      
      // Load user workspaces
      fetchTasks();
      fetchCoachingTip();
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('task_jwt_token');
    setUser(null);
    setTasks([]);
    setAiTip('');
    showToast('Logged out successfully.', 'info');
  };

  // CRUD OPERATIONS
  const handleCreateTask = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!taskTitle.trim()) {
      showToast('Task Title is required', 'error');
      return;
    }

    try {
      const newTask = await request<Task>('/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: taskTitle,
          description: taskDesc,
          category: taskCategory,
          priority: taskPriority,
          status: taskStatus,
          dueDate: taskDueDate,
          notes: taskNotes
        })
      });

      setTasks((prev) => [newTask, ...prev]);
      showToast('Task added successfully', 'success');
      
      // Clear Modal states
      setTaskTitle('');
      setTaskDesc('');
      setTaskCategory('Work');
      setTaskPriority('Medium');
      setTaskStatus('Pending');
      setTaskDueDate('');
      setTaskNotes('');
      setNlpInput('');
      setIsCreateModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Failed to create task', 'error');
    }
  };

  const handleUpdateTask = async (id: string, updates: Partial<Task>) => {
    try {
      const updated = await request<Task>(`/tasks/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err: any) {
      showToast(err.message || 'Failed updating task', 'error');
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      await request(`/tasks/${id}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t.id !== id));
      showToast('Task deleted successfully', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to delete task', 'error');
    }
  };

  const handleDuplicateTask = async (id: string) => {
    try {
      const duplicated = await request<Task>(`/tasks/${id}/duplicate`, { method: 'POST' });
      setTasks((prev) => [duplicated, ...prev]);
      showToast('Task duplicated successfully', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to duplicate task', 'error');
    }
  };

  const handleToggleArchive = async (id: string) => {
    try {
      const updated = await request<Task>(`/tasks/${id}/archive`, { method: 'POST' });
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      showToast(
        updated.isArchived ? 'Task archived successfully' : 'Task unarchived and restored',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Failed archiving task', 'error');
    }
  };

  const handleAddComment = async (id: string, text: string) => {
    try {
      const updated = await request<Task>(`/tasks/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err: any) {
      showToast('Failed to add comment', 'error');
    }
  };

  // AI Spark NLP natural language analysis helper
  const handleNlpParse = async () => {
    if (!nlpInput.trim()) {
      showToast('Please type a task description first', 'info');
      return;
    }
    setNlpLoading(true);

    try {
      const response = await request<AIAnalyzeResponse>('/ai/analyze-task', {
        method: 'POST',
        body: JSON.stringify({ description: nlpInput })
      });

      // Populate input states with AI responses
      setTaskTitle(response.suggestedTitle);
      setTaskCategory(response.category);
      setTaskPriority(response.priority);
      setTaskNotes(
        `[Gemini AI Estimate]: Est. duration: ${response.estimatedDuration} mins. \nRecommended action: ${response.actionStep}`
      );
      
      showToast(
        response.isRealAI 
          ? 'Gemini successfully parsed details!' 
          : 'Workspace parsed task description.', 
        'success'
      );
    } catch (err: any) {
      showToast('Error parsing text with AI', 'error');
    } finally {
      setNlpLoading(false);
    }
  };

  // Helper trigger when user accepts a suggestion from AI hub
  const handleAddFromAISuggestion = async (sug: {
    title: string;
    description: string;
    category: Task['category'];
    priority: Task['priority'];
    dueDate: string;
    notes: string;
  }) => {
    try {
      const newTask = await request<Task>('/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: sug.title,
          description: sug.description,
          category: sug.category,
          priority: sug.priority,
          status: 'Pending',
          dueDate: sug.dueDate,
          notes: sug.notes
        })
      });
      setTasks((prev) => [newTask, ...prev]);
      showToast('AI-suggested task added directly to your workspace!', 'success');
    } catch (err: any) {
      showToast('Could not add suggested task', 'error');
    }
  };

  const handleOpenTaskQuickCreate = (prefDate = '') => {
    if (prefDate) {
      setTaskDueDate(prefDate);
    }
    setIsCreateModalOpen(true);
  };

  // AUTH SCREEN RENDERING
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 bg-cover relative select-none">
        {/* Soft Background Accent circles */}
        <div className="absolute top-20 left-20 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl" />

        <div className="w-full max-w-md bg-white border border-slate-200 shadow-2xl rounded-2xl overflow-hidden p-8 relative z-10 animate-fade-in" id="auth-panel-card">
          <div className="flex flex-col items-center mb-6" id="auth-logo-header">
            <div className="w-11 h-11 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-200">
              Z
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight mt-3">Zenith Workspace Client</h1>
            <p className="text-xs text-slate-500 mt-1">
              {authMode === 'login' ? 'Please login to coordinate tasks' : 'Create a professional task profile'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4" id="auth-form">
            {authMode === 'register' && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Alex Smith"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                required
                placeholder="alex@workspace.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authMode === 'register' && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Confirm Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                />
              </div>
            )}

            {authError && (
              <div className="text-rose-600 text-xs font-bold bg-rose-50 border border-rose-100 rounded-xl p-3 text-center">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-100 cursor-pointer flex items-center justify-center gap-1.5"
            >
              {authLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{authMode === 'login' ? 'Login' : 'Sign Up'}</span>
            </button>
          </form>

          {/* Toggle triggers */}
          <div className="text-center mt-6 pt-4 border-t border-slate-100">
            <button
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login');
                setAuthError('');
              }}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              {authMode === 'login' 
                ? "Don't have an account? Sign Up" 
                : 'Already have an account? Login'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // CORE APP VIEW
  return (
    <div className="flex h-screen w-full bg-[#f8fafc] text-slate-900 font-sans overflow-hidden select-none">
      
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onLogout={handleLogout}
        completedTasksCount={tasks.filter((t) => t.status === 'Completed' && !t.isArchived).length}
        totalTasksCount={tasks.filter((t) => !t.isArchived).length}
      />

      {/* Main Workspace Frame */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* Dynamic header title block */}
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between flex-shrink-0 select-none">
          <div className="flex items-center gap-4">
            <span className="text-xs font-bold uppercase bg-indigo-50 border border-indigo-100 text-indigo-700 px-2.5 py-0.8 rounded-lg">
              UTC Sync Active
            </span>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-800">{user.name}</span>
              <div className="w-8 h-8 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 font-black italic text-xs">
                {user.name.substring(0, 2).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic Tab Switcher viewport */}
        <div className="flex-1 flex flex-col overflow-hidden min-h-0">
          {activeTab === 'dashboard' && (
            <DashboardView
              tasks={tasks}
              userName={user.name}
              onNavigateToTab={setActiveTab}
              onCreateTaskQuick={() => handleOpenTaskQuickCreate()}
              onOpenTaskDetails={setSelectedTask}
              aiTip={aiTip}
            />
          )}

          {activeTab === 'tasks' && (
            <TasksView
              tasks={tasks}
              onCreateTaskQuick={handleOpenTaskQuickCreate}
              onUpdateTask={handleUpdateTask}
              onDeleteTask={handleDeleteTask}
              onDuplicateTask={handleDuplicateTask}
              onToggleArchive={handleToggleArchive}
              onAddComment={handleAddComment}
              selectedTask={selectedTask}
              setSelectedTask={setSelectedTask}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              tasks={tasks}
              onOpenTaskDetails={setSelectedTask}
              onCreateTaskQuick={handleOpenTaskQuickCreate}
            />
          )}

          {activeTab === 'analytics' && (
            <DashboardView
              tasks={tasks}
              userName={user.name}
              onNavigateToTab={setActiveTab}
              onCreateTaskQuick={() => handleOpenTaskQuickCreate()}
              onOpenTaskDetails={setSelectedTask}
              aiTip={aiTip}
            />
          )}

          {activeTab === 'ai' && (
            <AISuggestionsHub
              tasks={tasks}
              onAddTaskFromAI={handleAddFromAISuggestion}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'archive' && (
            <TasksView
              tasks={tasks}
              onCreateTaskQuick={handleOpenTaskQuickCreate}
              onUpdateTask={handleUpdateTask}
              onDeleteTask={handleDeleteTask}
              onDuplicateTask={handleDuplicateTask}
              onToggleArchive={handleToggleArchive}
              onAddComment={handleAddComment}
              selectedTask={selectedTask}
              setSelectedTask={setSelectedTask}
              isArchiveTab={true}
            />
          )}
        </div>
      </main>

      {/* QUICK TASK CREATION MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6 z-50 animate-fade-in select-none">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col md:flex-row h-max">
            
            {/* Left Column: Traditional Form */}
            <div className="flex-1 p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-extrabold text-slate-900 text-base">Schedule Workspace Task</h3>
                <button 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateTask} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Task Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Complete UI mockups"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Description</label>
                  <textarea
                    placeholder="Provide short action checklist..."
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    rows={2}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category</label>
                    <select
                      value={taskCategory}
                      onChange={(e) => setTaskCategory(e.target.value as Task['category'])}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none"
                    >
                      <option value="Work">Work</option>
                      <option value="Personal">Personal</option>
                      <option value="Study">Study</option>
                      <option value="College">College</option>
                      <option value="Shopping">Shopping</option>
                      <option value="Health">Health</option>
                      <option value="Others">Others</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Priority</label>
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as Task['priority'])}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Due Date</label>
                    <input
                      type="date"
                      value={taskDueDate}
                      onChange={(e) => setTaskDueDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Initial Status</label>
                    <select
                      value={taskStatus}
                      onChange={(e) => setTaskStatus(e.target.value as Task['status'])}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2.5 pt-4 border-t border-slate-100">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
                  >
                    Create Task
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>

            {/* Right Column: AI Spark Parser */}
            <div className="md:w-80 bg-slate-50 border-t md:border-t-0 md:border-l border-slate-200 p-6 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-indigo-700 font-bold uppercase tracking-wider text-[10px]">
                  <Sparkles className="w-4 h-4 animate-pulse text-indigo-600" />
                  <span>AI Spark Parse ✨</span>
                </div>
                <h4 className="font-extrabold text-slate-800 text-xs leading-snug">Draft Task with Natural Language</h4>
                <p className="text-[11px] text-slate-500 leading-normal text-justify">
                  Type your task description naturally (e.g., "buy milk for health low priority, study for physics tomorrow") and let Gemini pre-fill categories, priorities, and durations.
                </p>

                <textarea
                  placeholder="E.g., Complete backend bug tracking specs for work. urgent!"
                  value={nlpInput}
                  onChange={(e) => setNlpInput(e.target.value)}
                  rows={4}
                  className="w-full bg-white border border-slate-200 text-xs rounded-xl p-3 placeholder-slate-400 focus:outline-none text-slate-800 font-medium"
                />
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  disabled={nlpLoading || !nlpInput.trim()}
                  onClick={handleNlpParse}
                  className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-650 hover:from-indigo-650 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-md shadow-indigo-100"
                >
                  {nlpLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Brain className="w-3.5 h-3.5 text-indigo-200" />
                  )}
                  <span>Parse & Auto-fill</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* FLOAT TOAST NOTIFICATIONS DRAWER */}
      <div className="fixed bottom-6 right-6 z-50 space-y-2 max-w-sm" id="global-toasts-drawer">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center justify-between gap-3 border animate-slide-in select-none ${
              toast.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-800' :
              toast.type === 'error' ? 'bg-rose-50 border-rose-100 text-rose-800' :
              'bg-blue-50 border-blue-100 text-blue-800'
            }`}
          >
            <span>{toast.message}</span>
            <button 
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

    </div>
  );
}
