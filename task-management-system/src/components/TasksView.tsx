import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  SlidersHorizontal, 
  Grid, 
  List, 
  Plus, 
  Copy, 
  Archive, 
  Trash2, 
  MessageSquare, 
  Paperclip, 
  History, 
  ArrowRight,
  Sparkles,
  User,
  Calendar,
  X,
  PlusCircle,
  HelpCircle
} from 'lucide-react';
import { Task, TaskComment, TaskActivity } from '../api';

interface TasksViewProps {
  tasks: Task[];
  onCreateTaskQuick: (prefilledDate?: string) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  onDuplicateTask: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onAddComment: (id: string, text: string) => void;
  selectedTask: Task | null;
  setSelectedTask: (task: Task | null) => void;
  isArchiveTab?: boolean;
}

export default function TasksView({
  tasks,
  onCreateTaskQuick,
  onUpdateTask,
  onDeleteTask,
  onDuplicateTask,
  onToggleArchive,
  onAddComment,
  selectedTask,
  setSelectedTask,
  isArchiveTab = false
}: TasksViewProps) {
  // Filter States
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [priority, setPriority] = useState('All');
  const [status, setStatus] = useState('All');
  const [sortBy, setSortBy] = useState('dateDesc');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');

  // Comment draft input
  const [commentText, setCommentText] = useState('');

  // Local state for dragging
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  // Filter & Sort Logic client side
  const filteredTasks = React.useMemo(() => {
    let result = tasks.filter(t => isArchiveTab ? t.isArchived : !t.isArchived);

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(t => 
        t.title.toLowerCase().includes(q) || 
        t.description.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
      );
    }

    if (category !== 'All') {
      result = result.filter(t => t.category === category);
    }

    if (priority !== 'All') {
      result = result.filter(t => t.priority === priority);
    }

    if (status !== 'All') {
      result = result.filter(t => t.status === status);
    }

    // Sort sorting
    if (sortBy === 'dateDesc') {
      result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else if (sortBy === 'dateAsc') {
      result.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    } else if (sortBy === 'alphabetical') {
      result.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'priority') {
      const weight = { 'Critical': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
      result.sort((a, b) => weight[b.priority] - weight[a.priority]);
    } else if (sortBy === 'dueDate') {
      result.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }

    return result;
  }, [tasks, search, category, priority, status, sortBy, isArchiveTab]);

  // Drag and Drop implementation
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedTaskId(id);
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // crucial to allow dropping!
  };

  const handleDrop = (e: React.DragEvent, targetStatus: Task['status']) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedTaskId;
    if (id) {
      onUpdateTask(id, { status: targetStatus });
      setDraggedTaskId(null);

      // Update selected task in sidebar if active
      if (selectedTask && selectedTask.id === id) {
        setSelectedTask({
          ...selectedTask,
          status: targetStatus,
          updatedAt: new Date().toISOString()
        });
      }
    }
  };

  const categories = ['All', 'Personal', 'Work', 'College', 'Study', 'Shopping', 'Health', 'Others'];
  const priorities = ['All', 'Low', 'Medium', 'High', 'Critical'];
  const statuses: Task['status'][] = ['Pending', 'In Progress', 'Completed', 'Cancelled'];

  const getPriorityBadgeColor = (p: Task['priority']) => {
    switch (p) {
      case 'Critical': return 'bg-red-50 text-red-700 border-red-100';
      case 'High': return 'bg-orange-50 text-orange-700 border-orange-100';
      case 'Medium': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'Low': return 'bg-slate-50 text-slate-600 border-slate-100';
    }
  };

  const getCategoryBadgeColor = (c: Task['category']) => {
    switch (c) {
      case 'Work': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'Personal': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'Study': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'College': return 'bg-indigo-50 text-indigo-700 border-indigo-100';
      case 'Shopping': return 'bg-rose-50 text-rose-700 border-rose-100';
      case 'Health': return 'bg-teal-50 text-teal-700 border-teal-100';
      default: return 'bg-slate-50 text-slate-700 border-slate-100';
    }
  };

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !selectedTask) return;
    onAddComment(selectedTask.id, commentText);
    
    // Optimistic local update to avoid delay
    const updated = {
      ...selectedTask,
      comments: [
        ...selectedTask.comments,
        {
          id: Math.random().toString(),
          text: commentText,
          userId: 'local',
          userName: 'You',
          createdAt: new Date().toISOString()
        }
      ]
    };
    setSelectedTask(updated);
    setCommentText('');
  };

  return (
    <div className="flex-1 flex overflow-hidden h-full relative" id="tasks-main-workspace">
      
      {/* Primary list body panel */}
      <div className="flex-1 flex flex-col p-8 overflow-hidden bg-[#f8fafc]">
        
        {/* Workspace Title bar */}
        <div className="flex items-center justify-between mb-6" id="tasks-header">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {isArchiveTab ? 'Archived Backlogs' : 'Task Workspace'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {isArchiveTab 
                ? 'Review previously completed or shelved items.' 
                : 'Manage, drag, filter, and plan tasks.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="bg-slate-200/60 p-1 rounded-xl flex gap-1">
              <button
                onClick={() => setViewMode('kanban')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'kanban' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Kanban Board"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'list' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {!isArchiveTab && (
              <button 
                onClick={() => onCreateTaskQuick()}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-md cursor-pointer transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Create Task</span>
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Search & Filters Toolbar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-4 items-center justify-between mb-6" id="filters-toolbar">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by title, description or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl py-2 pl-10 pr-4 text-xs w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all text-slate-700 font-medium"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Category Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cat:</span>
              <select 
                value={category} 
                onChange={(e) => setCategory(e.target.value)}
                className="bg-transparent border-none text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* Priority Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Priority:</span>
              <select 
                value={priority} 
                onChange={(e) => setPriority(e.target.value)}
                className="bg-transparent border-none text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                {priorities.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            {/* Status Filter (Active in List mode only) */}
            {viewMode === 'list' && (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status:</span>
                <select 
                  value={status} 
                  onChange={(e) => setStatus(e.target.value)}
                  className="bg-transparent border-none text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="All">All</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            )}

            {/* Sorting */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sort:</span>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent border-none text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="dateDesc">Newest Created</option>
                <option value="dateAsc">Oldest Created</option>
                <option value="alphabetical">A-Z Title</option>
                <option value="priority">High Priority</option>
                <option value="dueDate">Due Date</option>
              </select>
            </div>
          </div>
        </div>

        {/* MAIN TASKS BOARD / LISTS SCENARIO */}
        <div className="flex-1 overflow-auto min-h-0" id="tasks-scroll-canvas">
          
          {filteredTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center text-slate-400">
              <Search className="w-12 h-12 text-slate-300 mb-3" />
              <p className="font-bold text-base text-slate-700">No tasks match your filter criteria</p>
              <p className="text-xs text-slate-400 mt-1">Try resetting search parameters or create a new planning item.</p>
            </div>
          ) : viewMode === 'kanban' ? (
            
            /* KANBAN BOARD VIEW */
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 h-full items-start" id="kanban-grid-container">
              {statuses.map((colStatus) => {
                const statusTasks = filteredTasks.filter(t => t.status === colStatus);
                const colColors: Record<string, string> = {
                  'Pending': 'border-t-slate-400 bg-slate-100 text-slate-700',
                  'In Progress': 'border-t-amber-500 bg-amber-50 text-amber-700',
                  'Completed': 'border-t-emerald-500 bg-emerald-50 text-emerald-700',
                  'Cancelled': 'border-t-rose-400 bg-rose-50 text-rose-700'
                };
                return (
                  <div 
                    key={colStatus} 
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, colStatus)}
                    className="flex flex-col max-h-full bg-slate-100/70 border border-slate-200/80 rounded-2xl p-4 flex-1"
                    id={`kanban-col-${colStatus}`}
                  >
                    {/* Column Header */}
                    <div className="flex items-center justify-between mb-4 px-1 select-none">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${
                          colStatus === 'Pending' ? 'bg-slate-400' :
                          colStatus === 'In Progress' ? 'bg-amber-500' :
                          colStatus === 'Completed' ? 'bg-emerald-500' : 'bg-rose-500'
                        }`} />
                        <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">{colStatus}</h4>
                      </div>
                      <span className="text-[10px] font-black bg-slate-200/90 text-slate-500 px-2 py-0.5 rounded-full">
                        {statusTasks.length}
                      </span>
                    </div>

                    {/* Draggable Cards area */}
                    <div className="space-y-3.5 overflow-y-auto pr-1 flex-1 min-h-[150px]" id={`kanban-card-bucket-${colStatus}`}>
                      <AnimatePresence mode="popLayout">
                        {statusTasks.map((task) => (
                          <motion.div
                            key={task.id}
                            layout
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ 
                              layout: { type: "spring", stiffness: 350, damping: 30 },
                              opacity: { duration: 0.2 }
                            }}
                            draggable
                            onDragStart={(e) => handleDragStart(e, task.id)}
                            onClick={() => setSelectedTask(task)}
                            className={`bg-white p-4.5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md cursor-grab active:cursor-grabbing hover:border-slate-300 group relative ${
                              draggedTaskId === task.id ? 'opacity-40' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <span className={`px-2 py-0.5 text-[9px] font-bold rounded-md uppercase border ${getCategoryBadgeColor(task.category)}`}>
                                {task.category}
                              </span>
                              <span className={`px-2 py-0.5 text-[9px] font-extrabold rounded-md uppercase border ${getPriorityBadgeColor(task.priority)}`}>
                                {task.priority}
                              </span>
                            </div>

                            <h5 className="font-bold text-slate-800 text-xs tracking-tight group-hover:text-indigo-600 transition-colors leading-snug">
                              {task.title}
                            </h5>

                            {task.description && (
                              <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                                {task.description}
                              </p>
                            )}

                            {/* Footer details row */}
                            <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-50 text-[10px] text-slate-400 font-bold">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                <span>{task.dueDate || 'No Due Date'}</span>
                              </span>

                              <div className="flex items-center gap-2">
                                {task.comments.length > 0 && (
                                  <span className="flex items-center gap-0.5">
                                    <MessageSquare className="w-3 h-3" />
                                    <span>{task.comments.length}</span>
                                  </span>
                                )}
                                <span className="text-[9px] text-indigo-400 font-extrabold select-none opacity-0 group-hover:opacity-100 transition-all">
                                  DRAG ⠿
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>

                      {statusTasks.length === 0 && (
                        <div className="py-8 text-center text-slate-400 text-[11px] border border-dashed border-slate-300 rounded-xl select-none flex flex-col items-center justify-center bg-white/45">
                          <PlusCircle className="w-4 h-4 text-slate-300 mb-1" />
                          <span>Drag and drop items here</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            
            /* STANDARD LIST VIEW */
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100" id="list-view-container">
              <div className="grid grid-cols-12 p-4 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 select-none">
                <div className="col-span-6">Task Header</div>
                <div className="col-span-2">Category</div>
                <div className="col-span-2">Priority</div>
                <div className="col-span-2 text-right">Due Date / Status</div>
              </div>
              
              <AnimatePresence mode="popLayout">
                {filteredTasks.map((task) => (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ 
                      layout: { type: "spring", stiffness: 350, damping: 30 },
                      opacity: { duration: 0.15 }
                    }}
                    onClick={() => setSelectedTask(task)}
                    className="grid grid-cols-12 p-4 items-center hover:bg-slate-50/70 cursor-pointer group"
                  >
                    <div className="col-span-6 flex items-center gap-3 pr-4">
                      <input
                        type="checkbox"
                        checked={task.status === 'Completed'}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => onUpdateTask(task.id, { 
                          status: task.status === 'Completed' ? 'Pending' : 'Completed' 
                        })}
                        className="w-4.5 h-4.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <p className={`font-bold text-slate-800 text-xs truncate group-hover:text-indigo-600 transition-colors ${
                          task.status === 'Completed' ? 'line-through text-slate-400' : ''
                        }`}>
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-[10px] text-slate-400 truncate mt-0.5 max-w-md">{task.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="col-span-2">
                      <span className={`px-2 py-0.5 text-[9px] font-extrabold rounded-md border ${getCategoryBadgeColor(task.category)}`}>
                        {task.category}
                      </span>
                    </div>

                    <div className="col-span-2">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-md border ${getPriorityBadgeColor(task.priority)}`}>
                        {task.priority}
                      </span>
                    </div>

                    <div className="col-span-2 flex flex-col items-end gap-1.5 font-bold">
                      <span className={`px-2 py-0.5 text-[9px] rounded-full uppercase border ${
                        task.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                        task.status === 'In Progress' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                        task.status === 'Cancelled' ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-slate-50 text-slate-600 border-slate-100'
                      }`}>
                        {task.status}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">{task.dueDate || 'No Deadline'}</span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* DETAILED SIDE DRAWER (Opens when clicking any task) */}
      {selectedTask && (
        <div 
          className="absolute inset-y-0 right-0 w-96 bg-white border-l border-slate-200 shadow-2xl flex flex-col z-30 animate-slide-in select-none"
          id="task-details-drawer"
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50" id="drawer-header">
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ref ID: {selectedTask.id}</span>
              <h3 className="font-extrabold text-slate-900 text-sm truncate mt-0.5 leading-tight">{selectedTask.title}</h3>
            </div>
            <button 
              onClick={() => setSelectedTask(null)}
              className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Details Scroll Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6" id="drawer-scroll-body">
            
            {/* Status & Priority dropdown selectors */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Task Status</label>
                <select
                  value={selectedTask.status}
                  onChange={(e) => {
                    const statusVal = e.target.value as Task['status'];
                    onUpdateTask(selectedTask.id, { status: statusVal });
                    setSelectedTask({ ...selectedTask, status: statusVal, updatedAt: new Date().toISOString() });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Priority Level</label>
                <select
                  value={selectedTask.priority}
                  onChange={(e) => {
                    const prioVal = e.target.value as Task['priority'];
                    onUpdateTask(selectedTask.id, { priority: prioVal });
                    setSelectedTask({ ...selectedTask, priority: prioVal, updatedAt: new Date().toISOString() });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
            </div>

            {/* Category & Due Date */}
            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category</label>
                <select
                  value={selectedTask.category}
                  onChange={(e) => {
                    const catVal = e.target.value as Task['category'];
                    onUpdateTask(selectedTask.id, { category: catVal });
                    setSelectedTask({ ...selectedTask, category: catVal, updatedAt: new Date().toISOString() });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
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
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Due Date</label>
                <input
                  type="date"
                  value={selectedTask.dueDate || ''}
                  onChange={(e) => {
                    onUpdateTask(selectedTask.id, { dueDate: e.target.value });
                    setSelectedTask({ ...selectedTask, dueDate: e.target.value, updatedAt: new Date().toISOString() });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>
            </div>

            {/* Full description */}
            <div className="space-y-1 border-t border-slate-100 pt-4">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Task Description</label>
              <textarea
                value={selectedTask.description || ''}
                placeholder="No detailed description added..."
                onChange={(e) => {
                  onUpdateTask(selectedTask.id, { description: e.target.value });
                  setSelectedTask({ ...selectedTask, description: e.target.value });
                }}
                rows={3}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-justify"
              />
            </div>

            {/* Notes & Extra AI Info */}
            {selectedTask.notes && (
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 text-[11px] text-indigo-950 font-medium">
                <div className="flex items-center gap-1.5 text-indigo-700 font-bold uppercase tracking-wider text-[9px] mb-1">
                  <Sparkles className="w-3 h-3 animate-pulse" />
                  <span>AI Estimation & Notes</span>
                </div>
                <p className="leading-relaxed">{selectedTask.notes}</p>
              </div>
            )}

            {/* Custom Attachments Section */}
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Attachments</span>
                <span className="text-[9px] text-indigo-500 font-bold lowercase">supports drag-and-drop file upload</span>
              </label>
              <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center cursor-pointer hover:bg-slate-50/50 transition-all">
                <Paperclip className="w-5 h-5 text-slate-400 mx-auto mb-1.5" />
                <span className="text-[11px] font-bold text-slate-700 block">Drag & Drop file to upload</span>
                <span className="text-[9px] text-slate-400 mt-0.5 block">or click to manually browse storage</span>
              </div>
            </div>

            {/* Comment List Timeline */}
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Comments Timeline ({selectedTask.comments?.length || 0})</span>
              </label>

              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {selectedTask.comments?.map((comment) => (
                  <div key={comment.id} className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                      <span className="text-slate-700">{comment.userName}</span>
                      <span>{comment.createdAt.substring(11, 16)}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">{comment.text}</p>
                  </div>
                ))}
                {(!selectedTask.comments || selectedTask.comments.length === 0) && (
                  <p className="text-[11px] text-slate-400 text-center py-2 italic font-medium">No comments posted yet.</p>
                )}
              </div>

              {/* Comment form input */}
              <form onSubmit={handleSendComment} className="flex gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Type a team update..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs flex-1 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-3 bg-indigo-600 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  Post
                </button>
              </form>
            </div>

            {/* Activity History Logs */}
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 select-none">
                <History className="w-3.5 h-3.5" />
                <span>Workspace Audit Trail</span>
              </label>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {selectedTask.history?.map((act) => (
                  <div key={act.id} className="text-[10px] text-slate-500 leading-normal flex items-start gap-1">
                    <span className="text-indigo-400 mt-0.5">▪</span>
                    <span>
                      <strong className="text-slate-600">{act.userName}</strong>: {act.description}{' '}
                      <span className="text-[8px] text-slate-400 font-bold">({act.createdAt.substring(11, 16)})</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Controls Footer actions (Archive, duplicate, delete) */}
          <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between" id="drawer-footer">
            <button
              onClick={() => {
                onToggleArchive(selectedTask.id);
                setSelectedTask(null);
              }}
              className="flex items-center gap-1 px-3 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 hover:text-slate-900 rounded-xl cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{selectedTask.isArchived ? 'Unarchive' : 'Archive'}</span>
            </button>

            <button
              onClick={() => {
                onDuplicateTask(selectedTask.id);
                setSelectedTask(null);
              }}
              className="flex items-center gap-1 px-3 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 hover:text-slate-900 rounded-xl cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Duplicate</span>
            </button>

            <button
              onClick={() => {
                if (confirm('Are you sure you want to permanently delete this task?')) {
                  onDeleteTask(selectedTask.id);
                  setSelectedTask(null);
                }
              }}
              className="flex items-center gap-1 px-3 py-2 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 hover:bg-rose-100 rounded-xl cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
