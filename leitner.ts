import { CardProgress, CardStatus, LeitnerProgress, FlashCard } from './types';

// SM-2 Constants
const INITIAL_EASINESS = 2.5;
const MIN_EASINESS = 1.3;
const MASTERY_THRESHOLD = 3;

export function initializeProgress(setId: string, cards: FlashCard[]): LeitnerProgress {
  const cardProgress: Record<string, CardProgress> = {};

  cards.forEach(card => {
    cardProgress[card.id] = {
      cardId: card.id,
      easiness: INITIAL_EASINESS,
      interval: 0,
      repetitions: 0,
      due: Date.now(),
      status: 'new'
    };
  });

  return {
    setId,
    cardProgress,
    totalReviews: 0,
    correctAnswers: 0,
    incorrectAnswers: 0,
  };
}

export function syncProgressWithCards(
  progress: LeitnerProgress,
  currentCards: FlashCard[]
): LeitnerProgress {
  // Migration check: if progress has boxes but no cardProgress, migrate it
  const anyProgress = progress as any;
  if (anyProgress.boxes && !progress.cardProgress) {
    const migrated = initializeProgress(progress.setId, currentCards);
    // Optionally preserve some data like totalReviews if possible, but structure is too different
    return migrated;
  }

  const currentCardIds = new Set(currentCards.map(c => c.id));
  const newCardProgress = { ...progress.cardProgress };
  let changed = false;

  // Add new cards
  currentCards.forEach(card => {
    if (!newCardProgress[card.id]) {
      newCardProgress[card.id] = {
        cardId: card.id,
        easiness: INITIAL_EASINESS,
        interval: 0,
        repetitions: 0,
        due: Date.now(),
        status: 'new'
      };
      changed = true;
    }
  });

  // Remove deleted cards
  Object.keys(newCardProgress).forEach(id => {
    if (!currentCardIds.has(id)) {
      delete newCardProgress[id];
      changed = true;
    }
  });

  if (!changed) return progress;

  return {
    ...progress,
    cardProgress: newCardProgress,
  };
}

/**
 * SM-2 Algorithm implementation
 * quality: 0-5 (we use 0 for incorrect, 5 for correct for now)
 */
export function calculateSM2(
  quality: number,
  easiness: number,
  repetitions: number,
  previousInterval: number
): { easiness: number; interval: number; repetitions: number } {
  let nextRepetitions = quality >= 3 ? repetitions + 1 : 0;
  let nextEasiness = easiness + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  nextEasiness = Math.max(MIN_EASINESS, nextEasiness);

  let nextInterval: number;
  if (quality < 3) {
    nextInterval = 0; // Review again today
  } else {
    if (nextRepetitions === 1) {
      nextInterval = 1;
    } else if (nextRepetitions === 2) {
      nextInterval = 6;
    } else {
      nextInterval = Math.round(previousInterval * nextEasiness);
    }
  }

  return {
    easiness: nextEasiness,
    interval: nextInterval,
    repetitions: nextRepetitions
  };
}

export function updateCardProgress(
  progress: LeitnerProgress,
  cardId: string,
  correct: boolean
): LeitnerProgress {
  const card = progress.cardProgress[cardId];
  if (!card) return progress;

  const quality = correct ? 5 : 0;
  const sm2 = calculateSM2(quality, card.easiness, card.repetitions, card.interval);

  // Custom status logic based on user requirements
  let status: CardStatus = card.status;
  if (correct) {
    if (sm2.repetitions >= MASTERY_THRESHOLD) {
      status = 'mastered';
    } else if (status === 'new' || status === 'learning') {
      status = 'learning';
    } else {
      status = 'review';
    }
  } else {
    status = 'learning';
  }

  const newCardProgress = {
    ...progress.cardProgress,
    [cardId]: {
      ...card,
      ...sm2,
      due: Date.now() + sm2.interval * 24 * 60 * 60 * 1000,
      status
    }
  };

  return {
    ...progress,
    cardProgress: newCardProgress,
    totalReviews: progress.totalReviews + 1,
    correctAnswers: progress.correctAnswers + (correct ? 1 : 0),
    incorrectAnswers: progress.incorrectAnswers + (correct ? 0 : 1),
    lastStudied: Date.now(),
  };
}

export function getCardsToStudy(
  progress: LeitnerProgress,
  allCards: FlashCard[]
): FlashCard[] {
  const now = Date.now();

  // Sort cards by priority:
  // 1. Learning (re-queuing or current session)
  // 2. Due for review
  // 3. New cards

  const studyList = Object.values(progress.cardProgress)
    .filter(p => p.due <= now || p.status === 'learning' || p.status === 'new')
    .sort((a, b) => {
      // Prioritize status
      const statusOrder: Record<CardStatus, number> = {
        'learning': 0,
        'review': 1,
        'new': 2,
        'mastered': 3
      };

      if (statusOrder[a.status] !== statusOrder[b.status]) {
        return statusOrder[a.status] - statusOrder[b.status];
      }

      // Then prioritize by due date
      return a.due - b.due;
    });

  return studyList
    .map(p => allCards.find(c => c.id === p.cardId))
    .filter((c): c is FlashCard => c !== undefined);
}

export function getProgressStats(progress: LeitnerProgress) {
  const cardProgress = progress.cardProgress || {};
  const cards = Object.values(cardProgress);
  const totalCards = cards.length;
  const masteredCards = cards.filter(c => c.status === 'mastered').length;
  const learningCards = cards.filter(c => c.status === 'learning').length;
  const reviewCards = cards.filter(c => c.status === 'review').length;
  const newCards = cards.filter(c => c.status === 'new').length;

  const accuracy = progress.totalReviews > 0
    ? Math.round((progress.correctAnswers / progress.totalReviews) * 100)
    : 0;

  return {
    totalCards,
    masteredCards,
    learningCards,
    reviewCards,
    newCards,
    accuracy,
    totalReviews: progress.totalReviews,
  };
}

export function isCardMastered(progress: LeitnerProgress, cardId: string): boolean {
  return progress.cardProgress[cardId]?.status === 'mastered';
}
