// Core data types
export interface FlashCard {
  id: string;
  term: string;
  definition: string;
  flagged?: boolean;
}

export interface StudySet {
  id: string;
  title: string;
  description?: string;
  cards: FlashCard[];
  createdAt: number;
  updatedAt: number;
  visibility?: 'private' | 'shared_link' | 'public';
  shareToken?: string;
}

export type CardStatus = 'new' | 'learning' | 'review' | 'mastered';

export interface CardProgress {
  cardId: string;
  easiness: number; // SM-2 Easiness Factor
  interval: number; // Days until next review
  repetitions: number; // Number of consecutive correct answers
  due: number; // Timestamp for next review
  status: CardStatus;
}

export interface LeitnerProgress {
  setId: string;
  cardProgress: Record<string, CardProgress>;
  lastStudied?: number;
  totalReviews: number;
  correctAnswers: number;
  incorrectAnswers: number;
}

// Study session types
export interface StudySession {
  setId: string;
  mode: 'flashcard' | 'learn';
  currentCardIndex: number;
  shuffled: boolean;
  startedAt: number;
}

// Import/Export types
export interface ImportData {
  title: string;
  description?: string;
  cards: Array<{ term: string; definition: string }>;
}

export interface ExportData extends StudySet {
  progress?: LeitnerProgress;
}
