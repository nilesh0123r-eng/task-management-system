import React, { useState, useMemo } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Plus, 
  ListFilter,
  Grid
} from 'lucide-react';
import { Task } from '../api';

interface CalendarViewProps {
  tasks: Task[];
  onOpenTaskDetails: (task: Task) => void;
  onCreateTaskQuick: (prefilledDate?: string) => void;
}

type CalendarViewMode = 'month' | 'week' | 'day';

export default function CalendarView({
  tasks,
  onOpenTaskDetails,
  onCreateTaskQuick
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Navigation handlers
  const handlePrev = () => {
    const next = new Date(currentDate);
    if (viewMode === 'month') {
      next.setMonth(month - 1);
    } else if (viewMode === 'week') {
      next.setDate(next.getDate() - 7);
    } else {
      next.setDate(next.getDate() - 1);
    }
    setCurrentDate(next);
  };

  const handleNext = () => {
    const next = new Date(currentDate);
    if (viewMode === 'month') {
      next.setMonth(month + 1);
    } else if (viewMode === 'week') {
      next.setDate(next.getDate() + 7);
    } else {
      next.setDate(next.getDate() + 1);
    }
    setCurrentDate(next);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Month-name display
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Monthly logic
  const monthDaysGrid = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const prevMonthTotalDays = new Date(year, month, 0).getDate();

    const grid = [];

    // Fill previous month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const prevDate = new Date(year, month - 1, prevMonthTotalDays - i);
      grid.push({
        date: prevDate,
        isCurrentMonth: false,
        dayStr: String(prevMonthTotalDays - i)
      });
    }

    // Fill current month days
    for (let i = 1; i <= totalDays; i++) {
      const currDate = new Date(year, month, i);
      grid.push({
        date: currDate,
        isCurrentMonth: true,
        dayStr: String(i)
      });
    }

    // Fill next month padding to reach 42 grid cells (6 rows * 7 columns)
    const remaining = 42 - grid.length;
    for (let i = 1; i <= remaining; i++) {
      const nextDate = new Date(year, month + 1, i);
      grid.push({
        date: nextDate,
        isCurrentMonth: false,
        dayStr: String(i)
      });
    }

    return grid;
  }, [year, month]);

  // Weekly layout days calculation
  const weekDaysGrid = useMemo(() => {
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
    
    const grid = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      grid.push(d);
    }
    return grid;
  }, [currentDate]);

  // Retrieve tasks for a specific date
  const getTasksForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return tasks.filter(t => !t.isArchived && t.dueDate === dateStr);
  };

  const getPriorityColor = (p: Task['priority']) => {
    switch (p) {
      case 'Critical': return 'bg-red-500';
      case 'High': return 'bg-orange-500';
      case 'Medium': return 'bg-amber-500';
      default: return 'bg-slate-400';
    }
  };

  return (
    <div className="flex-1 flex flex-col p-8 overflow-hidden bg-[#f8fafc] h-full" id="calendar-workspace">
      
      {/* Title & Navigation Controls Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6" id="calendar-header">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-indigo-600" />
            <span>Interactive Calendar</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {viewMode === 'month' && `Month view: ${monthNames[month]} ${year}`}
            {viewMode === 'week' && `Weekly schedule view`}
            {viewMode === 'day' && `Daily schedule view`}
          </p>
        </div>

        {/* View Selection & Switchers */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Day / Week / Month selection pill */}
          <div className="bg-slate-200/60 p-1 rounded-xl flex gap-1 text-xs font-bold text-slate-500">
            {(['month', 'week', 'day'] as CalendarViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3.5 py-1.5 rounded-lg transition-all capitalize cursor-pointer ${
                  viewMode === mode ? 'bg-white text-indigo-600 shadow-sm' : 'hover:text-slate-800'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
            <button 
              onClick={handlePrev}
              className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button 
              onClick={handleToday}
              className="px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Today
            </button>
            <button 
              onClick={handleNext}
              className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-600 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* CALENDAR RENDERING WORKSPACE */}
      <div className="flex-1 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden min-h-0" id="calendar-canvas">
        
        {/* WEEKDAYS HEADER (Shown in Month & Week modes) */}
        {viewMode !== 'day' && (
          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/50 select-none">
            {weekDays.map((day) => (
              <div key={day} className="py-3 text-center text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                {day}
              </div>
            ))}
          </div>
        )}

        {/* MONTH VIEW GRID */}
        {viewMode === 'month' && (
          <div className="flex-1 grid grid-cols-7 grid-rows-6 divide-x divide-y divide-slate-100 overflow-y-auto" id="calendar-monthly-canvas">
            {monthDaysGrid.map((cell, idx) => {
              const dayTasks = getTasksForDate(cell.date);
              const isToday = cell.date.toDateString() === new Date().toDateString();
              const cellDateFormatted = cell.date.toISOString().split('T')[0];

              return (
                <div 
                  key={idx} 
                  className={`p-2 flex flex-col min-h-[90px] transition-colors relative group overflow-hidden ${
                    cell.isCurrentMonth ? 'bg-white' : 'bg-slate-50/50 text-slate-300'
                  }`}
                >
                  {/* Day Number Label */}
                  <div className="flex justify-between items-center mb-1.5">
                    <span className={`text-[11px] font-black w-5 h-5 rounded-full flex items-center justify-center select-none ${
                      isToday 
                        ? 'bg-indigo-600 text-white font-extrabold shadow-sm' 
                        : cell.isCurrentMonth ? 'text-slate-800' : 'text-slate-400'
                    }`}>
                      {cell.dayStr}
                    </span>
                    
                    {/* Hover create plus trigger */}
                    <button 
                      onClick={() => onCreateTaskQuick(cellDateFormatted)}
                      className="opacity-0 group-hover:opacity-100 p-0.5 text-indigo-600 hover:bg-indigo-50 rounded transition-all cursor-pointer"
                      title="Schedule task here"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Tasks on this day */}
                  <div className="flex-1 space-y-1 overflow-y-auto pr-0.5" id={`cal-tasks-${cellDateFormatted}`}>
                    {dayTasks.map((t) => (
                      <div
                        key={t.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenTaskDetails(t);
                        }}
                        className={`px-2 py-0.8 text-[10px] font-bold rounded-lg truncate text-slate-800 border flex items-center gap-1.5 transition-all hover:translate-x-0.5 cursor-pointer select-none bg-slate-50 hover:bg-slate-100 ${
                          t.status === 'Completed' ? 'line-through opacity-55 text-slate-400 border-slate-100' : 'border-slate-150'
                        }`}
                        title={t.title}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${getPriorityColor(t.priority)}`} />
                        <span className="truncate">{t.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* WEEK VIEW GRID */}
        {viewMode === 'week' && (
          <div className="flex-1 grid grid-cols-7 divide-x divide-slate-100 overflow-y-auto" id="calendar-weekly-canvas">
            {weekDaysGrid.map((dayDate, idx) => {
              const dayTasks = getTasksForDate(dayDate);
              const isToday = dayDate.toDateString() === new Date().toDateString();
              const cellDateFormatted = dayDate.toISOString().split('T')[0];

              return (
                <div 
                  key={idx} 
                  className={`p-4 flex flex-col min-h-[300px] bg-white relative group overflow-hidden ${
                    isToday ? 'bg-indigo-50/15' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-4 select-none">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{weekDays[dayDate.getDay()]}</span>
                      <span className={`text-base font-black ${isToday ? 'text-indigo-600' : 'text-slate-800'}`}>{dayDate.getDate()}</span>
                    </div>
                    
                    <button 
                      onClick={() => onCreateTaskQuick(cellDateFormatted)}
                      className="p-1 hover:bg-indigo-50 text-indigo-600 rounded-lg cursor-pointer opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                    {dayTasks.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => onOpenTaskDetails(t)}
                        className="p-2.5 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-150 cursor-pointer text-xs font-bold text-slate-800 space-y-1 transition-all"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${getPriorityColor(t.priority)}`} />
                          <span className="truncate leading-none">{t.title}</span>
                        </div>
                        <p className="text-[9px] bg-slate-200/70 text-slate-600 px-1.5 py-0.2 rounded w-max uppercase font-black">{t.category}</p>
                      </div>
                    ))}

                    {dayTasks.length === 0 && (
                      <div className="h-full border border-dashed border-slate-100 rounded-xl flex items-center justify-center py-12 text-slate-300 text-[10px] select-none text-center">
                        No tasks
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* DAILY SINGLE SCHEDULE VIEW */}
        {viewMode === 'day' && (
          <div className="flex-1 p-8 overflow-y-auto flex flex-col" id="calendar-daily-canvas">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3 select-none">
                <span className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 font-black text-xl flex items-center justify-center shadow-sm">
                  {currentDate.getDate()}
                </span>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h3>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">{weekDays[currentDate.getDay()]}</p>
                </div>
              </div>

              <button 
                onClick={() => onCreateTaskQuick(currentDate.toISOString().split('T')[0])}
                className="flex items-center gap-1 bg-indigo-650 hover:bg-indigo-700 bg-indigo-600 text-white rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task today</span>
              </button>
            </div>

            {/* Tasks of single day */}
            <div className="space-y-3 flex-1" id="calendar-daily-tasks">
              {getTasksForDate(currentDate).map((t) => (
                <div 
                  key={t.id} 
                  onClick={() => onOpenTaskDetails(t)}
                  className="p-4 bg-white border border-slate-200 rounded-xl hover:shadow-sm cursor-pointer flex items-center justify-between transition-all"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className={`w-3 h-3 rounded-full flex-shrink-0 ${getPriorityColor(t.priority)}`} />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 text-sm truncate leading-tight">{t.title}</p>
                      {t.description && <p className="text-xs text-slate-400 truncate mt-1 leading-normal">{t.description}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-extrabold uppercase">{t.category}</span>
                    <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-0.5 rounded-full font-black uppercase">{t.status}</span>
                  </div>
                </div>
              ))}

              {getTasksForDate(currentDate).length === 0 && (
                <div className="py-16 text-center text-slate-400 text-sm flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                  <CalendarIcon className="w-10 h-10 text-slate-300 mb-2 opacity-65" />
                  <p className="font-bold">No tasks scheduled for this day!</p>
                  <p className="text-xs text-slate-400 mt-1">Click the button above to schedule your first item.</p>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
