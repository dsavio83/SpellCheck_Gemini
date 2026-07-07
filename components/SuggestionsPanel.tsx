
import React, { useState } from 'react';
import { 
  Sparkles, 
  CheckCircle2, 
  X, 
  ArrowDown, 
  Target,
  Check,
  EyeOff,
  Eye,
  Info,
  Copy,
  Hash
} from 'lucide-react';
import { CorrectionSuggestion } from '../types';

interface GroupedSuggestion extends CorrectionSuggestion {
  count: number;
}

interface SuggestionsPanelProps {
  suggestions: CorrectionSuggestion[];
  isChecking: boolean;
  onAccept: (id: string) => void;
  onIgnore: (id: string) => void;
  onAlwaysIgnore?: (word: string) => void;
  onAcceptAll: () => void;
  onSelect: (s: CorrectionSuggestion) => void;
  isDarkMode: boolean;
  usageCount: number;
  maxUsage: number;
  selectedId: string | null;
}

const SuggestionsPanel: React.FC<SuggestionsPanelProps> = ({ 
  suggestions, 
  isChecking, 
  onAccept, 
  onIgnore, 
  onAlwaysIgnore,
  onAcceptAll,
  onSelect,
  isDarkMode,
  usageCount,
  maxUsage,
  selectedId
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const usagePercentage = Math.min(100, (usageCount / maxUsage) * 100);

  // Group suggestions by original text to count frequency
  const groupedSuggestions: GroupedSuggestion[] = suggestions.reduce((acc, current) => {
    const existing = acc.find(item => item.original === current.original && item.suggestion === current.suggestion);
    if (existing) {
      existing.count += 1;
    } else {
      acc.push({ ...current, count: 1 });
    }
    return acc;
  }, [] as GroupedSuggestion[]);

  const handleCopyAndSelect = (e: React.MouseEvent, s: CorrectionSuggestion) => {
    e.stopPropagation();
    navigator.clipboard.writeText(s.original);
    setCopiedId(s.id);
    onSelect(s);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className={`h-full flex flex-col transition-all duration-500 ${
      isDarkMode ? 'bg-zinc-950/40 text-zinc-300' : 'bg-white/80 text-zinc-800 backdrop-blur-xl'
    }`}>
      <div className="p-8 border-b border-zinc-100/50 dark:border-zinc-900/50">
        <div className="flex items-center gap-4 mb-8">
          <div className="bg-gradient-to-br from-purple-500 to-indigo-600 p-3 rounded-2xl text-white shadow-xl shadow-purple-500/20">
            <Sparkles size={20} />
          </div>
          <div>
            <h2 className="font-black text-base tracking-tight leading-none">Linguistic Intelligence</h2>
            <p className="text-[10px] opacity-40 font-black uppercase tracking-[0.2em] mt-1.5">v3.5 Next-Gen Engine</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
            <span className="opacity-40">Document Health</span>
            <span className={suggestions.length > 5 ? 'text-rose-500' : 'text-emerald-500'}>
              {suggestions.length === 0 ? 'Optimal' : `${suggestions.length} Issues Found`}
            </span>
          </div>
          <div className="h-2 bg-zinc-100 dark:bg-zinc-900 rounded-full overflow-hidden shadow-inner">
            <div 
              className={`h-full transition-all duration-1000 rounded-full ${
                suggestions.length > 10 ? 'bg-rose-500' : suggestions.length > 5 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.max(5, 100 - (suggestions.length * 5))}%` }}
            ></div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8 no-scrollbar">
        <div className="flex items-center justify-between px-2">
          <h3 className="text-[10px] font-black opacity-30 uppercase tracking-[0.3em]">Analysis Results</h3>
          {suggestions.length > 0 && (
            <button 
              onClick={onAcceptAll}
              className="text-[10px] font-black uppercase tracking-widest text-purple-600 hover:text-purple-700 transition-colors"
            >
              Resolve All
            </button>
          )}
        </div>

        {isChecking && (
          <div className="flex flex-col items-center justify-center py-20 animate-in fade-in zoom-in duration-500">
            <div className="relative">
                <Target size={48} className="animate-spin text-purple-500 opacity-20" />
                <Sparkles size={24} className="absolute inset-0 m-auto text-purple-600 animate-pulse" />
            </div>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] mt-6 opacity-40">Deconstructing Syntax...</p>
          </div>
        )}

        {!isChecking && groupedSuggestions.length === 0 && (
          <div className="flex flex-col items-center justify-center py-32 text-center px-10">
            <div className="w-20 h-20 bg-emerald-500/5 rounded-full flex items-center justify-center mb-6">
                <CheckCircle2 size={40} className="text-emerald-500/40" strokeWidth={1} />
            </div>
            <p className="text-[11px] font-black leading-relaxed uppercase tracking-[0.2em] opacity-30">Linguistic Harmony Achieved</p>
          </div>
        )}

        {!isChecking && groupedSuggestions.map((s) => (
          <div 
            key={s.id} 
            onClick={() => onSelect(s)}
            className={`group rounded-[2rem] border transition-all duration-500 cursor-pointer overflow-hidden ${
              selectedId === s.id ? 'ring-4 ring-purple-500/10 border-purple-500 shadow-2xl scale-[1.02]' : 'hover:border-zinc-300 dark:hover:border-zinc-700'
            } ${isDarkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-zinc-100 shadow-sm'}`}
          >
            <div className={`px-6 py-3 border-b text-[10px] font-black uppercase tracking-[0.2em] flex items-center justify-between font-tamil ${
              s.type === 'GRAMMAR' 
                ? 'bg-emerald-500/5 text-emerald-600 border-emerald-500/10' 
                : s.type === 'WATCH'
                    ? 'bg-blue-500/5 text-blue-600 border-blue-500/10'
                    : 'bg-rose-500/5 text-rose-600 border-rose-500/10'
            }`}>
              <div className="flex items-center gap-2">
                <span>{s.type === 'GRAMMAR' ? 'இலக்கணம்' : s.type === 'WATCH' ? 'கவனிப்பு' : 'எழுத்துப்பிழை'}</span>
                {s.count > 1 && (
                    <span className="bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 px-2 py-0.5 rounded-full text-[8px] flex items-center gap-1">
                        <Hash size={8} /> {s.count} times
                    </span>
                )}
              </div>
              <div className="flex items-center gap-2 opacity-40 group-hover:opacity-100 transition-opacity">
                {s.type !== 'WATCH' && (
                  <button 
                      onClick={(e) => { e.stopPropagation(); onAlwaysIgnore?.(s.original); }}
                      className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg transition-colors"
                  >
                      <EyeOff size={14} />
                  </button>
                )}
                {s.type === 'WATCH' ? <Eye size={14} /> : <Info size={14} />}
              </div>
            </div>

            <div className="p-6 space-y-6">
               <div className="space-y-4">
                  <div 
                    onClick={(e) => handleCopyAndSelect(e, s)}
                    className={`group/found relative p-4 rounded-2xl border flex items-center gap-4 transition-all active:scale-[0.98] ${
                      s.type === 'WATCH' 
                          ? 'bg-blue-50/30 border-blue-200/50 dark:bg-blue-500/5' 
                          : s.type === 'GRAMMAR' 
                              ? 'bg-zinc-50 dark:bg-zinc-950/40 border-zinc-100 dark:border-zinc-800' 
                              : 'bg-rose-50/30 border-rose-200/50 dark:bg-rose-500/5'
                    }`}
                  >
                    {copiedId === s.id && (
                      <div className="absolute inset-0 bg-zinc-900 text-white flex items-center justify-center rounded-2xl animate-in fade-in zoom-in duration-200 z-10">
                        <span className="text-[10px] font-black uppercase tracking-widest">Added to Clipboard</span>
                      </div>
                    )}
                    
                    <div className="shrink-0 w-8 h-8 rounded-full bg-white dark:bg-zinc-900 border flex items-center justify-center shadow-sm">
                        {s.type === 'WATCH' ? <Info size={14} className="text-blue-500" /> : <X size={14} className="text-rose-500" />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-[8px] opacity-40 uppercase font-black tracking-widest mb-1.5 flex items-center justify-between">
                        {s.type === 'WATCH' ? 'Contextual Term' : 'Detection'}
                        <Copy size={10} className="opacity-0 group-hover/found:opacity-100 transition-opacity" />
                      </p>
                      <p className={`text-base font-bold truncate font-tamil ${
                        s.type === 'WATCH' 
                            ? 'text-blue-600' 
                            : s.type === 'GRAMMAR' 
                                ? 'text-zinc-600 dark:text-zinc-400' 
                                : 'text-rose-600 line-through decoration-rose-500/30'
                        }`}>{s.original}</p>
                    </div>
                  </div>

                  {s.type !== 'WATCH' && (
                    <>
                        <div className="flex justify-center -my-4 opacity-10"><ArrowDown size={14} /></div>

                        <div className={`p-4 rounded-2xl border flex items-center gap-4 shadow-sm ${s.type === 'GRAMMAR' ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-emerald-500/5 border-emerald-500/20'}`}>
                            <div className="shrink-0 w-8 h-8 rounded-full bg-white dark:bg-zinc-900 border flex items-center justify-center shadow-sm">
                                <Check size={14} className="text-emerald-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[8px] opacity-40 uppercase font-black tracking-widest mb-1.5">Optimization</p>
                                <p className="text-base font-black text-emerald-600 truncate font-tamil">{s.suggestion}</p>
                            </div>
                        </div>
                    </>
                  )}
               </div>

               <div className="flex gap-3 px-1">
                 <div className={`w-1.5 h-auto rounded-full ${s.type === 'WATCH' ? 'bg-blue-500/20' : 'bg-purple-500/20'}`}></div>
                 <p className="text-[11px] font-bold opacity-50 font-tamil leading-relaxed py-1 italic">"{s.explanation}"</p>
               </div>

               <div className="flex items-center gap-3">
                 {s.type === 'WATCH' ? (
                    <button 
                        onClick={(e) => { e.stopPropagation(); onIgnore(s.id); }} 
                        className="flex-1 py-3 text-[10px] font-black uppercase tracking-[0.2em] bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-2xl flex items-center justify-center gap-2 shadow-xl hover:scale-[1.02] active:scale-95 transition-all"
                    >
                        Dismiss
                    </button>
                 ) : (
                    <>
                        <button onClick={(e) => { e.stopPropagation(); onIgnore(s.id); }} className="px-6 py-3 text-[10px] font-black uppercase tracking-widest border rounded-2xl hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors">Skip</button>
                        <button onClick={(e) => { e.stopPropagation(); onAccept(s.id); }} className="flex-1 py-3 text-[10px] font-black uppercase tracking-[0.2em] bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-2xl flex items-center justify-center gap-2 shadow-xl hover:scale-[1.02] active:scale-95 transition-all">
                        Update {s.count > 1 ? 'All' : ''}
                        </button>
                    </>
                 )}
               </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-8 border-t border-zinc-100/50 dark:border-zinc-900/50 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-900 text-[8px] font-black uppercase tracking-widest opacity-40">
            <Sparkles size={8} /> Secure AI Processing
        </div>
      </div>
    </div>
  );
};

export default SuggestionsPanel;
