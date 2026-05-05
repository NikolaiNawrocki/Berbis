import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Shuffle, RotateCcw, Leaf } from 'lucide-react';
import { StudySet, FlashCard } from './types';
import { Flashcard } from './Flashcard';

interface FlashcardModeProps {
  studySet: StudySet;
  onExit: () => void;
  onToggleFlag: (cardId: string) => void;
}

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function FlashcardMode({ studySet, onExit, onToggleFlag }: FlashcardModeProps) {
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [cards, setCards] = useState<FlashCard[]>(studySet.cards);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [studyDirection, setStudyDirection] = useState<'term' | 'definition'>('term');

  const flaggedCount = studySet.cards.filter(c => c.flagged).length;

  // Rebuild cards list when filter/shuffle mode changes (resets position)
  useEffect(() => {
    let newCards = onlyFlagged
      ? studySet.cards.filter(c => c.flagged)
      : studySet.cards;

    if (isShuffled) {
      newCards = shuffleArray(newCards);
    }

    setCards(newCards);
    setCurrentIndex(0);
  }, [onlyFlagged, isShuffled]);

  // Sync flagged state in-place when studySet.cards changes (without resetting position)
  useEffect(() => {
    setCards(prev => {
      const cardMap = new Map(studySet.cards.map(c => [c.id, c]));
      const updated = prev.map(c => {
        const latest = cardMap.get(c.id);
        return latest ? { ...c, flagged: latest.flagged } : c;
      });
      // If in onlyFlagged mode, remove cards that are no longer flagged
      return onlyFlagged ? updated.filter(c => c.flagged) : updated;
    });
  }, [studySet.cards]);

  const currentCard = cards[currentIndex];
  const progress = `${currentIndex + 1} / ${cards.length}`;

  // Reset flip when changing cards
  useEffect(() => {
    setIsFlipped(false);
  }, [currentIndex]);

  const handleNext = useCallback(() => {
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  }, [currentIndex, cards.length]);

  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  }, [currentIndex]);

  const handleShuffle = useCallback(() => {
    setIsShuffled(true);
  }, []);

  const handleReset = useCallback(() => {
    setIsShuffled(false);
  }, []);

  const handleToggleOnlyFlagged = useCallback(() => {
    setOnlyFlagged(prev => !prev);
  }, []);

  const handleToggleDirection = useCallback(() => {
    setStudyDirection(prev => prev === 'term' ? 'definition' : 'term');
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevious();
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setIsFlipped(!isFlipped);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrevious, isFlipped]);

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={onExit}
            className="text-muted-foreground hover:text-foreground font-body mb-4 flex items-center gap-2 transition-colors"
          >
            <ChevronLeft size={20} />
            Back to set
          </button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-display font-bold text-foreground mb-1">
                {studySet.title}
              </h1>
              <p className="text-muted-foreground font-body">Flashcard Mode</p>
            </div>
            <div className="flex gap-2">
              {flaggedCount > 0 && (
                <button
                  onClick={handleToggleOnlyFlagged}
                  className={`px-4 py-2 border rounded-lg transition-all font-body flex items-center gap-2 shadow-sm ${onlyFlagged
                    ? 'bg-green-600 text-white border-green-700'
                    : 'bg-card border-border text-foreground hover:bg-muted'
                    }`}
                  title={onlyFlagged ? "Show all cards" : "Study only flagged cards"}
                >
                  <Leaf size={16} fill={onlyFlagged ? "currentColor" : "none"} />
                  <span>Flagged ({flaggedCount})</span>
                </button>
              )}
              {isShuffled ? (
                <button
                  onClick={handleReset}
                  className="px-4 py-2 bg-card border border-border rounded-lg hover:bg-muted transition-colors font-body flex items-center gap-2 text-foreground shadow-sm"
                  title="Reset to original order"
                >
                  <RotateCcw size={16} />
                  Reset
                </button>
              ) : (
                <button
                  onClick={handleShuffle}
                  className="px-4 py-2 bg-card border border-border rounded-lg hover:bg-muted transition-colors font-body flex items-center gap-2 text-foreground shadow-sm"
                  title="Shuffle cards"
                >
                  <Shuffle size={16} />
                  Shuffle
                </button>
              )}
              <button
                onClick={handleToggleDirection}
                className="px-4 py-2 bg-card border border-border rounded-lg hover:bg-muted transition-colors font-body flex items-center gap-2 text-foreground shadow-sm"
                title={`Currently studying ${studyDirection}s first`}
              >
                <div className="flex items-center gap-1.5">
                  <span className={studyDirection === 'term' ? 'text-primary font-bold' : ''}>Term</span>
                  <span className="text-muted-foreground">↔</span>
                  <span className={studyDirection === 'definition' ? 'text-primary font-bold' : ''}>Def</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-body text-muted-foreground">{progress}</span>
            <span className="text-sm font-body text-muted-foreground">
              {Math.round(((currentIndex + 1) / cards.length) * 100)}%
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="bg-primary h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Flashcard */}
        <Flashcard
          card={currentCard}
          isFlipped={isFlipped}
          onFlip={() => setIsFlipped(!isFlipped)}
          onToggleFlag={onToggleFlag}
          frontSide={studyDirection}
        />

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            onClick={handlePrevious}
            disabled={currentIndex === 0}
            className="px-6 py-3 bg-card border border-border rounded-lg hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-all font-body flex items-center gap-2 shadow-sm text-foreground"
          >
            <ChevronLeft size={20} />
            Previous
          </button>
          <button
            onClick={handleNext}
            disabled={currentIndex === cards.length - 1}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-body flex items-center gap-2 shadow-sm"
          >
            Next
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Keyboard hints */}
        <div className="mt-8 text-center text-sm text-muted-foreground font-body">
          Use ← → arrow keys to navigate • Space/Enter to flip
        </div>
      </div>
    </div>
  );
}
