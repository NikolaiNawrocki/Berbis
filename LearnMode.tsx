import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { CheckCircle, XCircle, Trophy, ArrowLeft, Leaf, Target, BookOpen, Lock, Unlock, HelpCircle, Shuffle, RotateCcw, Trash2, MoreVertical } from 'lucide-react';
import { StudySet, FlashCard, LeitnerProgress } from './types';
import {
  initializeProgress,
  syncProgressWithCards,
  updateCardProgress,
  getCardsToStudy,
  isCardMastered,
} from './leitner';

const CHUNK_SIZE = 15;

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

interface LearnModeProps {
  studySet: StudySet;
  initialProgress?: LeitnerProgress;
  onExit: (progress: LeitnerProgress) => void;
  onToggleFlag: (cardId: string) => void;
}

export function LearnMode({ studySet, initialProgress, onExit, onToggleFlag }: LearnModeProps) {
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [progress, setProgress] = useState<LeitnerProgress>(() => {
    if (initialProgress) {
      return syncProgressWithCards(initialProgress, studySet.cards);
    }
    return initializeProgress(studySet.id, studySet.cards);
  });

  // Sync progress if cards change (e.g. after loading)
  useEffect(() => {
    setProgress(prev => syncProgressWithCards(prev, studySet.cards));
  }, [studySet.cards]);

  // Sync flagged state in pool/roundQueue when studySet.cards changes (e.g. after toggling a flag)
  useEffect(() => {
    const cardMap = new Map(studySet.cards.map(c => [c.id, c]));
    setPool(prev => prev.map(c => {
      const updated = cardMap.get(c.id);
      return updated ? { ...c, flagged: updated.flagged } : c;
    }));
    setRoundQueue(prev => prev.map(c => {
      const updated = cardMap.get(c.id);
      return updated ? { ...c, flagged: updated.flagged } : c;
    }));
  }, [studySet.cards]);


  const [verifiedOnce, setVerifiedOnce] = useState<Set<string>>(new Set());
  const [previousProgress, setPreviousProgress] = useState<LeitnerProgress | null>(null);

  // Session state
  const [pool, setPool] = useState<FlashCard[]>([]);
  const [roundQueue, setRoundQueue] = useState<FlashCard[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [cardsReviewedInSession, setCardsReviewedInSession] = useState<Set<string>>(new Set());
  const [studyDirection, setStudyDirection] = useState<'term-to-def' | 'def-to-term'>('term-to-def');
  const [lockInMode, setLockInMode] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (showMenu && !(e.target as Element).closest('.options-menu-container')) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMenu]);

  // Session-level stats (tracks only THIS session, per unique card)
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionIncorrect, setSessionIncorrect] = useState(0);
  const [sessionFirstAttempt, setSessionFirstAttempt] = useState<Record<string, boolean>>({});

  const flaggedCount = useMemo(() => studySet.cards.filter(c => c.flagged).length, [studySet.cards]);
  const currentCard = roundQueue[currentCardIndex];

  // Session-derived stats
  const sessionTotal = sessionCorrect + sessionIncorrect;
  const sessionAccuracy = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 0;
  const sessionMasteredCount = useMemo(() => {
    // Count cards from this session's pool that are now mastered in progress
    return pool.filter(c => isCardMastered(progress, c.id)).length;
  }, [pool, progress]);
  const totalCardsInSession = pool.length;

  // Persistence Key
  const storageKey = `learn_session_${studySet.id}`;


  // Initialize session state
  useEffect(() => {
    // Only attempt to restore from storage on initial mount / when the set changes,
    // not when the user is actively toggling filters like onlyFlagged or isShuffled.
    // If the storage doesn't match our current filters, we should just build a fresh session.
    const saved = localStorage.getItem(storageKey);
    let shouldRestore = false;
    
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Only restore if the filters match the saved ones!
        if (
          parsed.roundQueue && 
          parsed.roundQueue.length > 0 &&
          parsed.onlyFlagged === onlyFlagged &&
          parsed.isShuffled === isShuffled
        ) {
          shouldRestore = true;
          setPool(parsed.pool);
          setRoundQueue(parsed.roundQueue);
          setCurrentCardIndex(parsed.currentCardIndex);
          setCardsReviewedInSession(new Set(parsed.cardsReviewedInSession));
          setVerifiedOnce(new Set(parsed.verifiedOnce));
          setStudyDirection(parsed.studyDirection);
          setLockInMode(parsed.lockInMode);
        }
      } catch (e) {
        console.error('Failed to load saved session', e);
      }
    }

    if (shouldRestore) return;

    // Default initialization
    const cardsToUse = onlyFlagged
      ? studySet.cards.filter(c => c.flagged)
      : studySet.cards;

    let studyable = getCardsToStudy(progress, cardsToUse);
    if (isShuffled) {
      studyable = shuffleArray(studyable);
    }
    setPool(studyable);
    setRoundQueue(studyable.slice(0, CHUNK_SIZE));
    setCurrentCardIndex(0);
    setCardsReviewedInSession(new Set());
    setVerifiedOnce(new Set());
    setSessionComplete(false);
    setSessionCorrect(0);
    setSessionIncorrect(0);
    setSessionFirstAttempt({});
  }, [onlyFlagged, isShuffled, studySet.id, studySet.cards]);


  // Save session state to persistence
  useEffect(() => {
    if (sessionComplete) {
      localStorage.removeItem(storageKey);
      return;
    }

    // Only save if we actually have cards in the session
    if (pool.length === 0) return;

    const sessionState = {
      pool,
      roundQueue,
      currentCardIndex,
      cardsReviewedInSession: Array.from(cardsReviewedInSession),
      verifiedOnce: Array.from(verifiedOnce),
      studyDirection,
      lockInMode,
      isShuffled,
      onlyFlagged,
    };
    localStorage.setItem(storageKey, JSON.stringify(sessionState));
  }, [pool, roundQueue, currentCardIndex, cardsReviewedInSession, verifiedOnce, studyDirection, lockInMode, isShuffled, onlyFlagged, sessionComplete]);

  const handleResetSession = useCallback(() => {
    if (!window.confirm('Are you sure you want to restart this study session?')) return;
    localStorage.removeItem(storageKey);
    setSessionComplete(false);
    setSessionCorrect(0);
    setSessionIncorrect(0);
    setSessionFirstAttempt({});
    setCardsReviewedInSession(new Set());
    setVerifiedOnce(new Set());

    const cardsToUse = onlyFlagged ? studySet.cards.filter(c => c.flagged) : studySet.cards;
    let studyable = getCardsToStudy(progress, cardsToUse);
    if (isShuffled) studyable = shuffleArray(studyable);
    
    setPool(studyable);
    setRoundQueue(studyable.slice(0, CHUNK_SIZE));
    setCurrentCardIndex(0);
    setShowMenu(false);
  }, [storageKey, onlyFlagged, studySet.cards, progress, isShuffled]);

  const handleResetMastery = useCallback(() => {
    if (!window.confirm('Are you sure you want to completely erase all mastery progress for this set? This cannot be undone.')) return;
    
    const freshProgress = initializeProgress(studySet.id, studySet.cards);
    setProgress(freshProgress);
    localStorage.removeItem(storageKey);
    
    setSessionComplete(false);
    setSessionCorrect(0);
    setSessionIncorrect(0);
    setSessionFirstAttempt({});
    setCardsReviewedInSession(new Set());
    setVerifiedOnce(new Set());
    
    const cardsToUse = onlyFlagged ? studySet.cards.filter(c => c.flagged) : studySet.cards;
    let studyable = getCardsToStudy(freshProgress, cardsToUse);
    if (isShuffled) studyable = shuffleArray(studyable);
    
    setPool(studyable);
    setRoundQueue(studyable.slice(0, CHUNK_SIZE));
    setCurrentCardIndex(0);
    setShowMenu(false);
  }, [storageKey, studySet.id, studySet.cards, onlyFlagged, isShuffled]);

  const normalizeText = (text: string) => {
    return text.toLowerCase().trim().replace(/[^\w\s]/g, '');
  };

  const checkAnswer = useCallback(() => {
    if (!currentCard) return;

    const normalized = normalizeText(userAnswer);
    const correctAnswer = studyDirection === 'term-to-def'
      ? normalizeText(currentCard.definition)
      : normalizeText(currentCard.term);
    const correct = normalized === correctAnswer;

    setIsCorrect(correct);
    setShowResult(true);
    setPreviousProgress(progress); // Save for override

    // Track session stats: only count the FIRST attempt per unique card
    const isFirstAttempt = !(currentCard.id in sessionFirstAttempt);
    if (isFirstAttempt) {
      setSessionFirstAttempt(prev => ({ ...prev, [currentCard.id]: correct }));
      if (correct) {
        setSessionCorrect(prev => prev + 1);
      } else {
        setSessionIncorrect(prev => prev + 1);
      }
    }

    // Update global progress (SM-2)
    const newProgress = updateCardProgress(progress, currentCard.id, correct);
    setProgress(newProgress);

    if (correct) {
      const isMasteredNow = isCardMastered(newProgress, currentCard.id);
      if (!lockInMode || verifiedOnce.has(currentCard.id) || isMasteredNow) {
        // Card is finished for this session
        setCardsReviewedInSession(prev => new Set(prev).add(currentCard.id));
      } else {
        // Card is "Familiar" - mark as verified once and re-queue
        setVerifiedOnce(prev => new Set(prev).add(currentCard.id));
        setRoundQueue(prev => {
          const next = [...prev];
          // Re-queue 5-10 positions later or at the end of the round
          const reQueueIndex = Math.min(currentCardIndex + 8, next.length);
          next.splice(reQueueIndex, 0, currentCard);
          return next;
        });
      }
    } else {
      // Incorrect answer logic
      if (lockInMode) {
        // Reset verification on error in Lock-in mode
        setVerifiedOnce(prev => {
          const next = new Set(prev);
          next.delete(currentCard.id);
          return next;
        });
      }

      // Re-queue card 2-3 positions later in the current round
      setRoundQueue(prev => {
        const next = [...prev];
        const reQueueIndex = Math.min(currentCardIndex + 3, next.length);
        next.splice(reQueueIndex, 0, currentCard);
        return next;
      });
    }
  }, [currentCard, userAnswer, progress, currentCardIndex, lockInMode, verifiedOnce, studyDirection, sessionFirstAttempt]);

  const handleDontKnow = useCallback(() => {
    if (!currentCard) return;

    setUserAnswer('');
    setIsCorrect(false);
    setShowResult(true);
    setPreviousProgress(progress);

    // Track session stats: count as incorrect on first attempt
    const isFirstAttempt = !(currentCard.id in sessionFirstAttempt);
    if (isFirstAttempt) {
      setSessionFirstAttempt(prev => ({ ...prev, [currentCard.id]: false }));
      setSessionIncorrect(prev => prev + 1);
    }

    // Update global progress (SM-2) as incorrect
    const newProgress = updateCardProgress(progress, currentCard.id, false);
    setProgress(newProgress);

    // Incorrect answer logic
    if (lockInMode) {
      setVerifiedOnce(prev => {
        const next = new Set(prev);
        next.delete(currentCard.id);
        return next;
      });
    }

    // Re-queue card
    setRoundQueue(prev => {
      const next = [...prev];
      const reQueueIndex = Math.min(currentCardIndex + 3, next.length);
      next.splice(reQueueIndex, 0, currentCard);
      return next;
    });
  }, [currentCard, progress, currentCardIndex, lockInMode, sessionFirstAttempt]);

  const handleOverrideCorrect = useCallback(() => {
    if (!currentCard || !previousProgress) return;

    setIsCorrect(true);

    // Fix session stats: if this was tracked as incorrect on first attempt, swap it
    if (sessionFirstAttempt[currentCard.id] === false) {
      setSessionFirstAttempt(prev => ({ ...prev, [currentCard.id]: true }));
      setSessionCorrect(prev => prev + 1);
      setSessionIncorrect(prev => prev - 1);
    }

    // Restore previous progress and then apply a correct answer
    const newProgress = updateCardProgress(previousProgress, currentCard.id, true);
    setProgress(newProgress);

    const isMasteredNow = isCardMastered(newProgress, currentCard.id);

    // Remove the re-queued instances of this card from roundQueue
    setRoundQueue(prev => {
      // Keep everything up to currentCardIndex, then filter out any subsequent instances of currentCard
      const before = prev.slice(0, currentCardIndex + 1);
      const after = prev.slice(currentCardIndex + 1).filter(c => c.id !== currentCard.id);
      return [...before, ...after];
    });

    if (!lockInMode || verifiedOnce.has(currentCard.id) || isMasteredNow) {
      setCardsReviewedInSession(prev => new Set(prev).add(currentCard.id));
    } else {
      setVerifiedOnce(prev => new Set(prev).add(currentCard.id));
      // In Lock-in mode, it still needs another hit unless it's mastered
      setRoundQueue(prev => {
        const next = [...prev];
        const reQueueIndex = Math.min(currentCardIndex + 8, next.length);
        next.splice(reQueueIndex, 0, currentCard);
        return next;
      });
    }
  }, [currentCard, previousProgress, currentCardIndex, lockInMode, verifiedOnce, sessionFirstAttempt]);


  const handleNext = useCallback(() => {
    setUserAnswer('');
    setShowResult(false);

    if (currentCardIndex < roundQueue.length - 1) {
      setCurrentCardIndex(currentCardIndex + 1);
    } else {
      // Round complete, check if we have more in the pool
      const nextRemainingInPool = pool.filter(c =>
        !roundQueue.some(rc => rc.id === c.id) && !cardsReviewedInSession.has(c.id)
      );

      if (nextRemainingInPool.length > 0) {
        const nextRound = nextRemainingInPool.slice(0, CHUNK_SIZE);
        setRoundQueue(nextRound);
        setCurrentCardIndex(0);
      } else {
        setSessionComplete(true);
      }
    }
  }, [currentCardIndex, roundQueue, pool, cardsReviewedInSession]);

  const handleKeyPress = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (!showResult && userAnswer.trim()) {
          checkAnswer();
        } else if (showResult) {
          handleNext();
        }
      }
    },
    [showResult, userAnswer, checkAnswer, handleNext]
  );

  if (sessionComplete) {
    const completionMasteryPercent = totalCardsInSession > 0
      ? Math.round((sessionMasteredCount / totalCardsInSession) * 100)
      : 0;

    return (
      <div className="min-h-screen bg-background py-12 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <div className="mb-8 inline-block p-6 bg-primary/10 rounded-full">
            <Trophy size={64} className="text-primary" />
          </div>
          <h1 className="text-4xl font-display font-bold text-foreground mb-4">
            Session Complete! 🎉
          </h1>
          <p className="text-xl text-muted-foreground font-body mb-8">
            Great work studying <strong>{studySet.title}</strong>
          </p>

          {/* Stats */}
          <div className="bg-card rounded-2xl shadow-lg p-8 mb-8 border border-border">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <div className="text-3xl font-display font-bold text-primary">
                  {sessionAccuracy}%
                </div>
                <div className="text-sm text-muted-foreground font-body mt-1">Accuracy</div>
              </div>
              <div>
                <div className="text-3xl font-display font-bold text-green-500">
                  {sessionCorrect}
                </div>
                <div className="text-sm text-muted-foreground font-body mt-1">Correct</div>
              </div>
              <div>
                <div className="text-3xl font-display font-bold text-red-400">
                  {sessionIncorrect}
                </div>
                <div className="text-sm text-muted-foreground font-body mt-1">Missed</div>
              </div>
              <div>
                <div className="text-3xl font-display font-bold text-foreground">
                  {totalCardsInSession}
                </div>
                <div className="text-sm text-muted-foreground font-body mt-1">Cards Studied</div>
              </div>
            </div>

            {/* Mastery progress */}
            <div className="mt-8 pt-6 border-t border-border">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground font-medium">Overall Mastery</span>
                <span className="font-bold text-foreground">{completionMasteryPercent}%</span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-green-500 rounded-full transition-all duration-500"
                  style={{ width: `${completionMasteryPercent}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {sessionMasteredCount} of {totalCardsInSession} cards mastered (3+ correct in a row)
              </p>
            </div>
          </div>

          <button
            onClick={() => onExit(progress)}
            className="px-8 py-4 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-body text-lg shadow-lg"
          >
            Back to Set
          </button>
        </div>
      </div>
    );
  }

  if (!currentCard) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-muted-foreground font-body mb-4">No cards to study right now!</p>
          <button
            onClick={() => onExit(progress)}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-body"
          >
            Back to Set
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b bg-background/95 backdrop-blur z-10">
        <button
          onClick={() => onExit(progress)}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={20} />
          <span className="font-medium">Stop Learning</span>
        </button>
        <div className="flex items-center gap-6">
          {flaggedCount > 0 && (
            <button
              onClick={() => setOnlyFlagged(!onlyFlagged)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all text-sm font-medium ${onlyFlagged
                ? 'bg-green-600 text-white border-green-700'
                : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
            >
              <Leaf size={14} fill={onlyFlagged ? "currentColor" : "none"} />
              <span>Flagged ({flaggedCount})</span>
            </button>
          )}

          <div className="hidden lg:flex items-center gap-4 text-sm font-medium">
            <div className="flex items-center gap-1.5 text-blue-500">
              <BookOpen size={14} />
              <span>Remaining: {Math.max(0, totalCardsInSession - cardsReviewedInSession.size)}</span>
            </div>
            <div className="flex items-center gap-1.5 text-foreground">
              <Target size={14} />
              <span>Accuracy: {sessionTotal > 0 ? sessionAccuracy : '—'}%</span>
            </div>
            <div className="flex items-center gap-1.5 text-green-500">
              <CheckCircle size={14} />
              <span>Mastered: {sessionMasteredCount}/{totalCardsInSession}</span>
            </div>
          </div>

          <button
            onClick={() => setIsShuffled(!isShuffled)}
            className={`px-3 py-1.5 rounded-lg border transition-all text-sm font-medium flex items-center gap-2 ${isShuffled
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            title={isShuffled ? "Using shuffled order" : "Shuffle card order"}
          >
            <Shuffle size={14} />
            <span>Shuffle</span>
          </button>

          <button
            onClick={() => setStudyDirection(studyDirection === 'term-to-def' ? 'def-to-term' : 'term-to-def')}
            className="px-3 py-1.5 bg-card border border-border rounded-lg hover:bg-muted transition-colors text-sm font-medium flex items-center gap-2"
            title="Switch study direction"
          >
            <div className="flex items-center gap-1">
              <span className={studyDirection === 'term-to-def' ? 'text-primary font-bold' : ''}>Term</span>
              <span className="text-muted-foreground">→</span>
              <span className={studyDirection === 'def-to-term' ? 'text-primary font-bold' : ''}>Def</span>
            </div>
          </button>

          <button
            onClick={() => {
              setLockInMode(!lockInMode);
              setVerifiedOnce(new Set()); // Reset session verification on toggle
            }}
            className={`px-3 py-1.5 rounded-lg border transition-all text-sm font-medium flex items-center gap-2 ${lockInMode
              ? 'bg-amber-500 text-white border-amber-600'
              : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            title={lockInMode ? "Unlock: Cards finished after 1 correct answer" : "Lock-in: Cards require 2 correct answers"}
          >
            {lockInMode ? <Lock size={14} /> : <Unlock size={14} />}
            <span className="hidden md:inline">Lock-in</span>
          </button>

          {/* Options Menu */}
          <div className="relative options-menu-container">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className={`p-1.5 rounded-lg border transition-all ${showMenu
                ? 'bg-muted text-foreground border-border'
                : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
            >
              <MoreVertical size={20} />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-card border border-border rounded-xl shadow-xl py-2 z-50 animate-fade-in">
                <button
                  onClick={handleResetSession}
                  className="w-full px-4 py-2 text-left flex items-center gap-3 text-sm text-foreground hover:bg-muted transition-colors"
                >
                  <RotateCcw size={16} className="text-blue-500" />
                  Restart Session
                </button>
                <div className="h-px bg-border my-1 mx-2" />
                <button
                  onClick={handleResetMastery}
                  className="w-full px-4 py-2 text-left flex items-center gap-3 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <Trash2 size={16} />
                  Reset All Mastery
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 bg-muted/20">
        <div className="w-full max-w-2xl">
          {/* Progress Bar (Overall Session) */}
          <div className="mb-4">
            <div className="flex justify-between text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2">
              <span>Session Progress</span>
              <span>{cardsReviewedInSession.size} / {totalCardsInSession} Cards Done</span>
            </div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${(cardsReviewedInSession.size / Math.max(1, totalCardsInSession)) * 100}%` }}
              />
            </div>
          </div>

          {/* Round Progress */}
          <div className="mb-8 flex gap-1.5">
            {roundQueue.map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 flex-1 rounded-full transition-all ${idx < currentCardIndex
                  ? 'bg-primary/40'
                  : idx === currentCardIndex
                    ? 'bg-primary ring-2 ring-primary/20'
                    : 'bg-muted-foreground/20'
                  }`}
              />
            ))}
          </div>

          {/* Card */}
          <div className="bg-card border rounded-3xl shadow-sm p-8 md:p-12 text-center min-h-[400px] flex flex-col items-center justify-center mb-8 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-primary/10 opacity-0 animate-fade-in" />

            <div className="mb-8">
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {studyDirection === 'term-to-def' ? 'Term' : 'Definition'}
                </span>
                {lockInMode && (verifiedOnce.has(currentCard.id) || isCardMastered(progress, currentCard.id)) && (
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-tighter flex items-center gap-1 ${isCardMastered(progress, currentCard.id)
                    ? 'bg-green-100 text-green-700'
                    : 'bg-amber-100 text-amber-700'
                    }`}>
                    {isCardMastered(progress, currentCard.id) ? (
                      <>
                        <Trophy size={10} />
                        Mastered
                      </>
                    ) : (
                      <>
                        <Target size={10} />
                        Familiar
                      </>
                    )}
                  </span>
                )}

              </div>
              <h2 className="text-3xl md:text-4xl font-display font-medium text-foreground mt-2">
                {studyDirection === 'term-to-def' ? currentCard.term : currentCard.definition}
              </h2>
            </div>

            <button
              onClick={() => onToggleFlag(currentCard.id)}
              className={`absolute top-6 right-6 p-2 rounded-lg transition-all ${currentCard.flagged
                ? 'text-green-600 bg-green-600/10'
                : 'text-muted-foreground hover:text-green-600 hover:bg-green-600/10'
                }`}
              title={currentCard.flagged ? "Unflag term" : "Flag term"}
            >
              <Leaf size={20} fill={currentCard.flagged ? "currentColor" : "none"} />
            </button>

            {showResult && (
              <div className="animate-slide-up w-full">
                <div className="w-16 h-px bg-border mx-auto mb-8" />
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {studyDirection === 'term-to-def' ? 'Definition' : 'Term'}
                </span>
                <p className="text-xl md:text-2xl font-body text-foreground mt-4 leading-relaxed">
                  {studyDirection === 'term-to-def' ? currentCard.definition : currentCard.term}
                </p>
              </div>
            )}

            {!showResult ? (
              <div className="w-full mt-8">
                <input
                  type="text"
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your answer..."
                  className="w-full px-6 py-4 bg-muted/30 border-2 border-transparent focus:border-primary/20 focus:bg-background rounded-xl focus:outline-none font-body text-lg text-center transition-all mb-4"
                  autoFocus
                />
                <div className="flex gap-3">
                  <button
                    onClick={handleDontKnow}
                    className="flex-1 py-4 bg-muted text-muted-foreground rounded-xl font-medium text-lg hover:bg-muted/80 transition-all"
                  >
                    <span className="flex items-center justify-center gap-2">
                      <HelpCircle size={20} />
                      Don't know
                    </span>
                  </button>
                  <button
                    onClick={checkAnswer}
                    disabled={!userAnswer.trim()}
                    className="flex-[2] py-4 bg-primary text-primary-foreground rounded-xl font-medium text-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0"
                  >
                    Check Answer
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full mt-8 animate-fade-in">
                <div
                  className={`p-4 rounded-xl mb-6 flex items-center justify-center gap-3 ${isCorrect ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'
                    }`}
                >
                  {isCorrect ? <CheckCircle size={24} /> : <XCircle size={24} />}
                  <span className="font-bold text-lg">
                    {isCorrect ? 'Correct!' : 'Not quite'}
                  </span>
                </div>

                {!isCorrect && (
                  <div className="mb-6 flex flex-col items-center">
                    <div className="text-muted-foreground mb-4">
                      <span className="text-xs uppercase tracking-wider font-bold block mb-1">Your Answer</span>
                      <span className="line-through">{userAnswer}</span>
                    </div>
                    <button
                      onClick={handleOverrideCorrect}
                      className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-primary hover:bg-primary/5 rounded-lg transition-colors border border-primary/20"
                    >
                      <CheckCircle size={16} />
                      I was actually correct
                    </button>
                  </div>
                )}


                <button
                  onClick={handleNext}
                  className="w-full py-4 bg-primary text-primary-foreground rounded-xl font-medium text-lg hover:bg-primary/90 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0"
                >
                  {currentCardIndex < roundQueue.length - 1 ||
                    (pool.length - cardsReviewedInSession.size) > 0 ? 'Next Card' : 'Finish Session'}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
