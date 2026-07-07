
export type CorrectionType = 'SPELLING' | 'GRAMMAR' | 'WATCH' | 'CONTEXT' | 'CLARITY' | 'IMPROVEMENT';

export interface CorrectionSuggestion {
  id: string;
  original: string;
  suggestion: string;
  type: CorrectionType;
  explanation: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export type ViewState = 'drafts' | 'subscription' | 'trash' | 'account' | 'editor' | 'gallery';

export interface Draft {
  id: string;
  title: string;
  content: string;
  lastEdited: string;
  wordCount: number;
}

export interface WordGallery {
  ignore: string[];
  watch: string[];
}
