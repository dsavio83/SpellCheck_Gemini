
import React, { useState, useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { 
  ChevronLeft,
  RotateCcw,
  Languages,
  ChevronDown,
  Bold,
  Italic,
  Search as SearchIcon,
  Sparkles,
  X,
  ChevronUp,
  Undo2,
  Redo2,
  Pencil,
  Check,
  Type as TypeIcon,
  Globe
} from 'lucide-react';
import { CorrectionSuggestion, Draft } from '../types';

interface EditorAreaProps {
  draft: Draft;
  onSave: (id: string, content: string) => void;
  onUpdateTitle: (id: string, title: string) => void;
  onBack: () => void;
  onCheck: (text: string) => void;
  onTranslate: (text: string, targetLang: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  isDarkMode: boolean;
  isChecking: boolean;
  suggestions: CorrectionSuggestion[];
  watchList: string[];
  selectedSuggestionId: string | null;
}

const LANGUAGES = [
  { code: 'English', name: 'ஆங்கிலம் (English)' },
  { code: 'Hindi', name: 'இந்தி (Hindi)' },
  { code: 'Malayalam', name: 'மலையாளம் (Malayalam)' },
  { code: 'Tamil', name: 'தமிழ் (Tamil)' },
];

const EditorArea = forwardRef(({ 
  draft, 
  onSave, 
  onUpdateTitle,
  onBack, 
  onCheck, 
  onTranslate,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  isDarkMode, 
  isChecking,
  suggestions,
  watchList,
  selectedSuggestionId
}: EditorAreaProps, ref) => {
  const [content, setContent] = useState(draft.content);
  const [title, setTitle] = useState(draft.title);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(draft.title);
  
  const [showFontSizeMenu, setShowFontSizeMenu] = useState(false);
  const [showTranslateMenu, setShowTranslateMenu] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [matchIndices, setMatchIndices] = useState<number[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(-1);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const fontSizeRef = useRef<HTMLDivElement>(null);
  const translateRef = useRef<HTMLDivElement>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const FONT_SIZES = Array.from({ length: 36 - 12 + 1 }, (_, i) => 12 + i);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (fontSizeRef.current && !fontSizeRef.current.contains(event.target as Node)) {
        setShowFontSizeMenu(false);
      }
      if (translateRef.current && !translateRef.current.contains(event.target as Node)) {
        setShowTranslateMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleScroll = () => {
    if (textareaRef.current && highlightRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop;
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  useImperativeHandle(ref, () => ({
    focusOnText: (text: string) => {
      if (textareaRef.current) {
        const index = content.indexOf(text);
        if (index !== -1) {
          highlightIndex(index, text.length);
        }
      }
    }
  }));

  const highlightIndex = (index: number, length: number) => {
    if (!textareaRef.current) return;
    const el = textareaRef.current;
    el.focus();
    el.setSelectionRange(index, index + length);
    const linesBefore = content.substring(0, index).split('\n');
    const lineNum = linesBefore.length - 1;
    const lineHeight = fontSize * 1.8;
    const viewportHeight = el.clientHeight;
    const lineTop = (lineNum * lineHeight);
    const scrollPos = lineTop - (viewportHeight / 2) + (lineHeight / 2);
    el.scrollTo({ top: Math.max(0, scrollPos), behavior: 'smooth' });
  };

  useEffect(() => {
    setContent(draft.content);
    setTitle(draft.title);
    setTempTitle(draft.title);
    setIsEditingTitle(false);
  }, [draft]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;
      if (isCmdOrCtrl) {
        if (e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) onRedo(); else onUndo();
        } else if (e.key.toLowerCase() === 'y') {
          e.preventDefault();
          onRedo();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onUndo, onRedo]);

  useEffect(() => {
    if (findText && findText.length > 0) {
      const indices: number[] = [];
      let idx = content.indexOf(findText);
      while (idx !== -1) {
        indices.push(idx);
        idx = content.indexOf(findText, idx + 1);
      }
      setMatchIndices(indices);
      if (indices.length > 0 && currentMatchIndex === -1) {
        setCurrentMatchIndex(0);
        highlightIndex(indices[0], findText.length);
      }
    } else {
      setMatchIndices([]);
      setCurrentMatchIndex(-1);
    }
  }, [findText, content]);

  const goToNextMatch = () => {
    if (matchIndices.length === 0) return;
    const nextIdx = (currentMatchIndex + 1) % matchIndices.length;
    setCurrentMatchIndex(nextIdx);
    highlightIndex(matchIndices[nextIdx], findText.length);
  };

  const goToPrevMatch = () => {
    if (matchIndices.length === 0) return;
    const prevIdx = (currentMatchIndex - 1 + matchIndices.length) % matchIndices.length;
    setCurrentMatchIndex(prevIdx);
    highlightIndex(matchIndices[prevIdx], findText.length);
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setContent(newContent);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      onSave(draft.id, newContent);
    }, 1000);
  };

  const handleTitleSave = () => {
    const newTitle = tempTitle.trim() || 'Untitled draft';
    setTitle(newTitle);
    onUpdateTitle(draft.id, newTitle);
    setIsEditingTitle(false);
  };

  const handleTitleCancel = () => {
    setTempTitle(title);
    setIsEditingTitle(false);
  };

  const handleFindReplace = (all: boolean = false) => {
    if (!findText) return;
    const newContent = all 
      ? content.split(findText).join(replaceText)
      : content.replace(findText, replaceText);
    setContent(newContent);
    onSave(draft.id, newContent);
  };

  const renderHighlightedContent = () => {
    const selectedSugg = suggestions.find(s => s.id === selectedSuggestionId);
    const selectedWord = selectedSugg?.original;

    const highlightWords: { text: string; type: string }[] = [];

    // 1. Add selected suggestion
    if (selectedWord) {
      highlightWords.push({ text: selectedWord, type: 'SELECTED' });
    }

    // 2. Add other suggestions
    suggestions.forEach(s => {
      if (s.original.trim() && s.id !== selectedSuggestionId) {
        // Only push if it doesn't match the selected word (to prevent duplicate highlight conflicts)
        if (s.original.toLowerCase() !== selectedWord?.toLowerCase()) {
          highlightWords.push({ text: s.original, type: s.type });
        }
      }
    });

    // 3. Add watchlist items
    watchList.forEach(w => {
      if (w.trim() && w.toLowerCase() !== selectedWord?.toLowerCase()) {
        highlightWords.push({ text: w, type: 'WATCH' });
      }
    });

    if (highlightWords.length === 0) return content;

    // Sort by length descending so that longer phrases are matched first in the regex
    const sortedWords = [...highlightWords].sort((a, b) => b.text.length - a.text.length);
    
    // Escape regex special characters
    const escapedWords = sortedWords.map(w => w.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    
    // Filter out duplicates in escapedWords to keep regex clean
    const uniqueEscapedWords = Array.from(new Set(escapedWords));
    if (uniqueEscapedWords.length === 0) return content;

    const regex = new RegExp(`(${uniqueEscapedWords.join('|')})`, 'gi');
    const parts = content.split(regex);

    return parts.map((part, i) => {
      // Find the match in our sorted list (matching case-insensitively)
      const match = sortedWords.find(w => w.text.toLowerCase() === part.toLowerCase());
      if (match) {
        if (match.type === 'SELECTED') {
          return (
            <mark 
              key={i} 
              className="bg-purple-500/40 text-transparent border-b-2 border-purple-500 transition-all duration-300 rounded-sm"
            >
              {part}
            </mark>
          );
        }

        // Map other types to their styles
        let styleClass = '';
        let customBg = '';

        switch (match.type) {
          case 'SPELLING':
            styleClass = 'border-b-2 border-dashed border-rose-500';
            customBg = isDarkMode ? 'rgba(244, 63, 94, 0.25)' : 'rgba(244, 63, 94, 0.12)';
            break;
          case 'GRAMMAR':
            styleClass = 'border-b-2 border-dashed border-emerald-500';
            customBg = isDarkMode ? 'rgba(16, 185, 129, 0.25)' : 'rgba(16, 185, 129, 0.12)';
            break;
          case 'CONTEXT':
            styleClass = 'border-b-2 border-dashed border-amber-500';
            customBg = isDarkMode ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.12)';
            break;
          case 'CLARITY':
            styleClass = 'border-b-2 border-dashed border-blue-500';
            customBg = isDarkMode ? 'rgba(59, 130, 246, 0.25)' : 'rgba(59, 130, 246, 0.12)';
            break;
          case 'IMPROVEMENT':
            styleClass = 'border-b-2 border-dashed border-purple-400';
            customBg = isDarkMode ? 'rgba(192, 132, 252, 0.25)' : 'rgba(192, 132, 252, 0.12)';
            break;
          case 'WATCH':
            styleClass = 'border-b-2 border-dashed border-cyan-500';
            customBg = isDarkMode ? 'rgba(6, 182, 212, 0.25)' : 'rgba(6, 182, 212, 0.12)';
            break;
          default:
            styleClass = 'border-b-2 border-dashed border-rose-400';
            customBg = 'rgba(244, 63, 94, 0.1)';
        }

        return (
          <mark 
            key={i} 
            className={`text-transparent ${styleClass} transition-all duration-300 rounded-sm`}
            style={{ backgroundColor: customBg }}
          >
            {part}
          </mark>
        );
      }
      return <span key={i} className="text-transparent">{part}</span>;
    });
  };

  return (
    <div className={`flex flex-col h-full transition-colors duration-300 print:bg-white print:text-black ${isDarkMode ? 'bg-zinc-950 text-zinc-100' : 'bg-[#F2F2F7] text-gray-900'}`}>
      <div className={`px-4 py-3 border-b flex items-center justify-between gap-4 sticky top-0 z-20 print:hidden ${isDarkMode ? 'bg-zinc-950/80 backdrop-blur-md border-zinc-900' : 'bg-white/80 backdrop-blur-md border-gray-100 shadow-sm'}`}>
        <div className="flex items-center gap-3">
          <button onClick={onBack} className={`p-2 rounded-xl transition-all ${isDarkMode ? 'hover:bg-zinc-900 text-zinc-400' : 'hover:bg-gray-50 text-gray-500'}`}>
            <ChevronLeft size={20} />
          </button>
          {isEditingTitle ? (
            <div className="flex items-center gap-2">
              <input 
                autoFocus
                type="text"
                value={tempTitle}
                onChange={(e) => setTempTitle(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleTitleSave(); if (e.key === 'Escape') handleTitleCancel(); }}
                className={`px-3 py-1.5 text-sm font-bold rounded-lg border outline-none focus:ring-2 focus:ring-purple-500 transition-all font-tamil ${isDarkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-gray-50 border-gray-200'}`}
              />
              <button onClick={handleTitleSave} className="p-1.5 text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded-lg transition-all"><Check size={18} /></button>
              <button onClick={handleTitleCancel} className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-all"><X size={18} /></button>
            </div>
          ) : (
            <div className="flex items-center gap-2 group cursor-pointer" onClick={() => setIsEditingTitle(true)}>
              <h2 className="text-sm font-black tracking-tight font-tamil truncate max-w-[200px]">{title}</h2>
              <Pencil size={12} className="opacity-0 group-hover:opacity-40 transition-opacity" />
            </div>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button disabled={!canUndo} onClick={onUndo} className={`p-2 rounded-xl transition-all ${canUndo ? (isDarkMode ? 'hover:bg-zinc-900 text-zinc-300' : 'hover:bg-gray-50 text-gray-700') : 'opacity-20'}`} title="Undo (Ctrl+Z)"><Undo2 size={18} /></button>
          <button disabled={!canRedo} onClick={onRedo} className={`p-2 rounded-xl transition-all ${canRedo ? (isDarkMode ? 'hover:bg-zinc-900 text-zinc-300' : 'hover:bg-gray-50 text-gray-700') : 'opacity-20'}`} title="Redo (Ctrl+Y)"><Redo2 size={18} /></button>
          <div className="w-[1px] h-4 bg-gray-200 dark:bg-zinc-800 mx-2" />

          <div className="relative" ref={fontSizeRef}>
            <button onClick={() => setShowFontSizeMenu(!showFontSizeMenu)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${isDarkMode ? 'hover:bg-zinc-900' : 'hover:bg-gray-50'}`}>
              <TypeIcon size={16} />
              <span>{fontSize}px</span>
              <ChevronDown size={14} />
            </button>
            {showFontSizeMenu && (
              <div className={`absolute top-full left-0 mt-2 w-24 max-h-48 overflow-y-auto rounded-2xl border shadow-2xl z-50 py-2 no-scrollbar animate-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-gray-100'}`}>
                {FONT_SIZES.map(size => (
                  <button key={size} onClick={() => { setFontSize(size); setShowFontSizeMenu(false); }} className={`w-full px-4 py-1.5 text-xs text-left transition-all ${fontSize === size ? 'bg-purple-600 text-white font-bold' : (isDarkMode ? 'hover:bg-zinc-800 text-zinc-400' : 'hover:bg-gray-50 text-gray-600')}`}>{size}px</button>
                ))}
              </div>
            )}
          </div>

          <div className="relative" ref={translateRef}>
            <button onClick={() => setShowTranslateMenu(!showTranslateMenu)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${isDarkMode ? 'hover:bg-zinc-900' : 'hover:bg-gray-50'}`}>
              <Globe size={16} />
              <span className="hidden sm:inline">மொழிபெயர்ப்பு</span>
              <ChevronDown size={14} />
            </button>
            {showTranslateMenu && (
              <div className={`absolute top-full right-0 mt-2 w-56 rounded-2xl border shadow-2xl z-50 py-2 no-scrollbar animate-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-gray-100'}`}>
                <p className="px-4 py-2 text-[10px] font-black uppercase tracking-widest opacity-30 border-b dark:border-zinc-800 mb-2">Target Language</p>
                {LANGUAGES.map(lang => (
                  <button 
                    key={lang.code} 
                    onClick={() => { onTranslate(content, lang.code); setShowTranslateMenu(false); }} 
                    className={`w-full px-4 py-2.5 text-[11px] font-bold text-left transition-all font-tamil ${isDarkMode ? 'hover:bg-zinc-800 text-zinc-300' : 'hover:bg-gray-50 text-gray-700'}`}
                  >
                    {lang.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button onClick={() => setShowFindReplace(!showFindReplace)} className={`p-2 rounded-xl transition-all ${showFindReplace ? 'bg-purple-600 text-white' : (isDarkMode ? 'hover:bg-zinc-900 text-zinc-400' : 'hover:bg-gray-50 text-gray-500')}`}><SearchIcon size={18} /></button>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => onCheck(content)} disabled={isChecking} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all shadow-lg active:scale-95 ${isChecking ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-400' : 'bg-purple-600 text-white shadow-purple-500/20 hover:bg-purple-700'}`}>
            {isChecking ? <RotateCcw size={14} className="animate-spin" /> : <Sparkles size={14} />}
            <span>{isChecking ? 'Processing...' : 'Check'}</span>
          </button>
        </div>
      </div>

      {showFindReplace && (
        <div className={`px-4 py-2 border-b flex flex-wrap items-center gap-3 animate-in slide-in-from-top duration-300 ${isDarkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-gray-50 border-gray-100'}`}>
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <input type="text" placeholder="Find..." value={findText} onChange={(e) => setFindText(e.target.value)} className={`flex-1 px-3 py-1.5 text-xs rounded-lg border outline-none focus:ring-2 focus:ring-purple-500 ${isDarkMode ? 'bg-zinc-950 border-zinc-800' : 'bg-white border-gray-200'}`} />
            {matchIndices.length > 0 && (
              <div className="flex items-center gap-1 px-2 text-[10px] font-bold opacity-40 uppercase tracking-widest">
                <span>{currentMatchIndex + 1} / {matchIndices.length}</span>
                <button onClick={goToPrevMatch} className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded"><ChevronUp size={14} /></button>
                <button onClick={goToNextMatch} className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded"><ChevronDown size={14} /></button>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <input type="text" placeholder="Replace with..." value={replaceText} onChange={(e) => setReplaceText(e.target.value)} className={`flex-1 px-3 py-1.5 text-xs rounded-lg border outline-none focus:ring-2 focus:ring-purple-500 ${isDarkMode ? 'bg-zinc-950 border-zinc-800' : 'bg-white border-gray-200'}`} />
            <div className="flex gap-1">
              <button onClick={() => handleFindReplace(false)} className="px-3 py-1.5 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-lg text-[10px] font-black uppercase tracking-widest hover:opacity-90 active:scale-95 transition-all">Replace</button>
              <button onClick={() => handleFindReplace(true)} className="px-3 py-1.5 border rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all">All</button>
            </div>
          </div>
          <button onClick={() => setShowFindReplace(false)} className="p-1.5 opacity-40 hover:opacity-100 transition-opacity"><X size={18} /></button>
        </div>
      )}

      <div className={`flex-1 relative overflow-hidden transition-colors duration-300 ${isDarkMode ? 'bg-zinc-950' : 'bg-white'}`}>
        {isChecking && (
          <div className={`absolute inset-0 z-30 backdrop-blur-[2px] flex flex-col items-center justify-center animate-in fade-in duration-500 ${isDarkMode ? 'bg-zinc-950/50' : 'bg-white/50'}`}>
             <div className={`p-8 rounded-[2.5rem] shadow-2xl border flex flex-col items-center gap-6 transition-colors duration-300 ${isDarkMode ? 'bg-zinc-900 border-zinc-800 text-zinc-100' : 'bg-white border-zinc-100 text-gray-900'}`}>
                <RotateCcw size={48} className="animate-spin text-purple-600" />
                <div className="text-center">
                  <p className="text-sm font-black uppercase tracking-[0.2em] mb-2">AI Working</p>
                  <p className="text-[10px] font-bold opacity-40 font-tamil">தயவுசெய்து காத்திருக்கவும்...</p>
                </div>
             </div>
          </div>
        )}
        <div ref={highlightRef} className="absolute inset-0 p-8 sm:p-12 md:p-20 pointer-events-none whitespace-pre-wrap break-words font-tamil overflow-y-auto no-scrollbar" style={{ fontSize: `${fontSize}px`, lineHeight: '1.8', color: 'transparent' }} aria-hidden="true">{renderHighlightedContent()}</div>
        <textarea ref={textareaRef} value={content} onChange={handleContentChange} onScroll={handleScroll} className={`absolute inset-0 w-full h-full p-8 sm:p-12 md:p-20 resize-none outline-none font-tamil transition-colors duration-300 bg-transparent overflow-y-auto no-scrollbar ${isDarkMode ? 'text-zinc-100 selection:bg-purple-500/30' : 'text-gray-950 selection:bg-purple-100'}`} style={{ fontSize: `${fontSize}px`, lineHeight: '1.8' }} spellCheck={false} placeholder="Start writing in Tamil..." />
      </div>

      <div className={`px-6 py-2 border-t flex items-center justify-between text-[10px] font-black uppercase tracking-widest opacity-40 print:hidden ${isDarkMode ? 'border-zinc-900' : 'border-gray-50'}`}>
        <div className="flex items-center gap-6"><span>{content.length} characters</span><span>{content.trim() ? content.trim().split(/\s+/).length : 0} words</span></div>
        <div className="flex items-center gap-4"><div className="flex items-center gap-2"><div className={`w-2 h-2 rounded-full ${isChecking ? 'bg-purple-500 animate-pulse' : 'bg-emerald-500'}`} /><span>{isChecking ? 'Processing' : 'Live Sync'}</span></div></div>
      </div>
    </div>
  );
});

export default EditorArea;
