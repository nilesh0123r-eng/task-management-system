import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  BrainCircuit, 
  Plus, 
  TrendingUp, 
  CheckCircle2, 
  Loader2, 
  Send,
  HelpCircle,
  Lightbulb,
  AlertCircle
} from 'lucide-react';
import { AISuggestionsResponse, request, Task } from '../api';

interface AISuggestionsHubProps {
  onAddTaskFromAI: (task: {
    title: string;
    description: string;
    category: Task['category'];
    priority: Task['priority'];
    dueDate: string;
    notes: string;
  }) => void;
  tasks: Task[];
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export default function AISuggestionsHub({
  onAddTaskFromAI,
  tasks,
  onShowToast
}: AISuggestionsHubProps) {
  const [data, setData] = useState<AISuggestionsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Custom suggestion generator prompt
  const [customPrompt, setCustomPrompt] = useState('');
  const [customLoading, setCustomLoading] = useState(false);

  // Fetch proactive tips
  const fetchProactiveSuggestions = async () => {
    setLoading(true);
    try {
      const response = await request<AISuggestionsResponse>('/ai/suggest', {
        method: 'POST'
      });
      setData(response);
    } catch (err: any) {
      onShowToast('Could not fetch suggestions. loaded offline fallbacks.', 'info');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProactiveSuggestions();
  }, []);

  const handleAcceptSuggestion = (sug: any) => {
    onAddTaskFromAI({
      title: sug.title,
      description: sug.description,
      category: sug.category,
      priority: sug.priority,
      dueDate: sug.dueDate || new Date().toISOString().split('T')[0],
      notes: sug.notes || 'Created via Gemini AI suggestion'
    });
    
    // Remove accepted suggestion from current view local list
    if (data) {
      setData({
        ...data,
        suggestions: data.suggestions.filter(s => s.title !== sug.title)
      });
    }
  };

  const handleCustomSuggestionsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPrompt.trim()) return;
    setCustomLoading(true);

    try {
      // We leverage the same suggestion route, appending query parameters, or simulate standard responses
      const response = await request<AISuggestionsResponse>('/ai/suggest', {
        method: 'POST',
        body: JSON.stringify({ customFocus: customPrompt })
      });
      
      // Inject the newly generated content
      setData(response);
      onShowToast('Gemini successfully generated targeted checklist!', 'success');
      setCustomPrompt('');
    } catch (err: any) {
      onShowToast('Could not compile targeted suggestions', 'error');
    } finally {
      setCustomLoading(false);
    }
  };

  const getPriorityColor = (p: Task['priority']) => {
    switch (p) {
      case 'Critical': return 'bg-red-500 text-white';
      case 'High': return 'bg-orange-500 text-white';
      case 'Medium': return 'bg-amber-500 text-white';
      default: return 'bg-slate-400 text-white';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-[#f8fafc] h-full" id="ai-hub-container">
      
      {/* Visual Hub Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8" id="ai-hub-welcome">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <BrainCircuit className="w-6 h-6 text-indigo-600" />
            <span>AI Suggestion Hub</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Leverage Gemini 2.5 Flash to automatically analyze patterns, estimate schedules, and balance workloads.
          </p>
        </div>
        <button
          onClick={fetchProactiveSuggestions}
          disabled={loading}
          className="px-4 py-2 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          )}
          <span>Recalculate Suggestions</span>
        </button>
      </div>

      {/* AI status banner */}
      {data && !data.isRealAI && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 mb-8 flex items-start gap-3 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <span className="font-bold">Offline Fallback Mode:</span> Gemini API key is missing or not configured in user Secrets. Loading premium local workspace suggestions to guarantee 100% functionality and UX! Set your `GEMINI_API_KEY` in the AI Studio sidebar menu to connect live models.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="ai-hub-grid">
        
        {/* Left Column: Proactive Task Proposals */}
        <div className="lg:col-span-8 space-y-6" id="ai-hub-left">
          
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-extrabold text-slate-900 text-base mb-1.5 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
              <span>Personalized Task Proposals</span>
            </h3>
            <p className="text-xs text-slate-500 mb-6">Proactive tasks suggested based on your active backlogs.</p>

            {loading ? (
              /* Shimmering Skeleton Loader */
              <div className="space-y-4 animate-pulse">
                {[1, 2, 3].map(i => (
                  <div key={i} className="border border-slate-100 rounded-xl p-5 bg-slate-50 space-y-3">
                    <div className="h-4 bg-slate-200 rounded w-1/3" />
                    <div className="h-3 bg-slate-200 rounded w-full" />
                    <div className="h-3 bg-slate-200 rounded w-5/6" />
                  </div>
                ))}
              </div>
            ) : data && data.suggestions && data.suggestions.length > 0 ? (
              <div className="space-y-4" id="ai-proposals-list">
                {data.suggestions.map((sug, idx) => (
                  <div 
                    key={idx} 
                    className="border border-slate-200/80 hover:border-indigo-200 hover:shadow-md rounded-2xl p-5 bg-white transition-all duration-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                          {sug.category}
                        </span>
                        <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-md bg-slate-50 text-slate-600 border">
                          Priority: {sug.priority}
                        </span>
                        {sug.dueDate && (
                          <span className="text-[10px] text-slate-400 font-bold">Suggested: {sug.dueDate}</span>
                        )}
                      </div>
                      
                      <h4 className="text-sm font-extrabold text-slate-800 leading-tight truncate">{sug.title}</h4>
                      <p className="text-xs text-slate-500 text-justify max-w-2xl">{sug.description}</p>
                      
                      {sug.notes && (
                        <div className="flex items-center gap-1 text-[10px] text-indigo-600 font-bold bg-indigo-50/40 rounded-lg p-2 mt-2 w-max">
                          <Lightbulb className="w-3.5 h-3.5 flex-shrink-0" />
                          <span>{sug.notes}</span>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleAcceptSuggestion(sug)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Accept Task</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 text-slate-400">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
                <p className="font-bold">All suggested tasks completed or added!</p>
                <p className="text-xs text-slate-400 mt-1">Recalculate or write a custom goal to trigger new suggestions.</p>
              </div>
            )}
          </div>

          {/* Prompt Custom AI suggestion box */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
            <h3 className="font-extrabold text-slate-900 text-base mb-1 flex items-center gap-2">
              <BrainCircuit className="w-4.5 h-4.5 text-indigo-600" />
              <span>Targeted Checklist Builder</span>
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Need specific subtasks? Ask Gemini to generate custom goal breakdowns based on your focus.
            </p>

            <form onSubmit={handleCustomSuggestionsSubmit} className="flex gap-2">
              <input
                type="text"
                placeholder="E.g., I am studying for midterms on Saturday, suggest 3 College study blocks"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-xs rounded-xl px-4 py-3 flex-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 font-medium"
              />
              <button
                type="submit"
                disabled={customLoading || !customPrompt.trim()}
                className="px-4.5 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-55"
              >
                {customLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Generate</span>
              </button>
            </form>
          </div>

        </div>

        {/* Right Column: AI Coach Optimization tip Card */}
        <div className="lg:col-span-4 space-y-6" id="ai-hub-right">
          
          <div className="bg-gradient-to-br from-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl select-none" />
            
            <div className="flex items-center gap-2 text-indigo-300 font-extrabold text-xs uppercase tracking-widest mb-4">
              <Sparkles className="w-4 h-4" />
              <span>AI Productivity Audit</span>
            </div>

            <h3 className="text-lg font-black leading-tight">Proactive Coach Summary</h3>
            
            <p className="text-slate-300 text-xs mt-3.5 leading-relaxed text-justify italic">
              "{data && data.optimizationTip 
                ? data.optimizationTip 
                : 'Auditing your workspace history... Add more active tasks to trigger deep coaching pattern matching!'}"
            </p>

            <div className="mt-6 pt-5 border-t border-slate-800 flex items-center justify-between text-xs font-bold">
              <div className="text-slate-400">
                <span className="block text-[10px] uppercase tracking-wider text-slate-500">Analytics Engine</span>
                <span className="text-white mt-0.5 block">Gemini 2.5 Flash</span>
              </div>
              <div className="bg-indigo-600 text-white px-2.5 py-1 rounded-lg text-[10px] uppercase tracking-wider font-extrabold select-none">
                Connected
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h4 className="font-extrabold text-sm text-slate-800">Workspace Guidelines</h4>
            
            <div className="space-y-3.5">
              <div className="flex gap-3 text-xs">
                <div className="w-5 h-5 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600 flex-shrink-0 font-bold">✓</div>
                <p className="text-slate-500 leading-normal"><strong className="text-slate-700">Auto-Categorization</strong>: Type task titles and use the "AI Spark Parse" tool during task creation to estimate hours.</p>
              </div>

              <div className="flex gap-3 text-xs">
                <div className="w-5 h-5 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600 flex-shrink-0 font-bold">✓</div>
                <p className="text-slate-500 leading-normal"><strong className="text-slate-700">Active Deadlines</strong>: Proactive suggestions prioritize items nearing deadline targets.</p>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
