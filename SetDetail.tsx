import React from 'react';
import { BookOpen, Brain, ChevronLeft, Calendar, Edit, Trash2, Leaf, Sparkles, Share2, Plus } from 'lucide-react';
import { StudySet, LeitnerProgress } from './types';
import { getProgressStats } from './leitner';

interface SetDetailProps {
  studySet: StudySet;
  progress?: LeitnerProgress;
  onBack: () => void;
  onEdit: () => void;
  onDeleteSet: (setId: string) => void;
  onStartFlashcards: () => void;
  onStartLearn: () => void;
  onToggleFlag: (cardId: string) => void;
  onShare: (setId: string, visibility: 'private' | 'shared_link' | 'public') => void;
  isPublicSource?: boolean;
  onSaveCopy?: () => void;
}

export function SetDetail({
  studySet,
  progress,
  onBack,
  onEdit,
  onDeleteSet,
  onStartFlashcards,
  onStartLearn,
  onToggleFlag,
  onShare,
  isPublicSource,
  onSaveCopy,
}: SetDetailProps) {
  const stats = progress ? getProgressStats(progress) : null;
  const formattedDate = new Date(studySet.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm font-medium"
          >
            <ChevronLeft size={18} />
            Back to Library
          </button>
          <div className="flex items-center gap-3">
            {isPublicSource ? (
              <div className="px-3 py-1.5 bg-primary/10 text-primary rounded-full text-xs font-bold flex items-center gap-2">
                <Sparkles size={14} />
                Shared Set
              </div>
            ) : (
              <>
                <button
                  onClick={() => {
                    if (confirm('Delete this set? This cannot be undone.')) {
                      onDeleteSet(studySet.id);
                    }
                  }}
                  className="flex items-center gap-2 text-muted-foreground hover:text-destructive transition-colors text-sm font-medium"
                >
                  <Trash2 size={16} />
                  Delete
                </button>
                <button
                  onClick={onEdit}
                  className="flex items-center gap-2 text-primary hover:text-primary/80 transition-colors text-sm font-medium"
                >
                  <Edit size={16} />
                  Edit Set
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
          <div className="space-y-8">
            {/* Title Section */}
            <div>
              <h1 className="text-4xl font-display font-bold tracking-tight text-foreground mb-3">{studySet.title}</h1>
              <div className="flex items-center gap-4 text-muted-foreground text-sm">
                <span className="flex items-center gap-1.5 bg-muted px-2.5 py-1 rounded-full">
                  <BookOpen size={14} />
                  {studySet.cards.length} cards
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} />
                  {formattedDate}
                </span>
              </div>
              {studySet.description && (
                <p className="mt-4 text-lg text-muted-foreground leading-relaxed text-balance">
                  {studySet.description}
                </p>
              )}
            </div>

            {/* Cards List */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Cards in this set</h2>
              <div className="grid gap-4">
                {studySet.cards.map((card) => (
                  <div key={card.id} className="bg-card border rounded-xl p-6 shadow-sm flex gap-6 relative group">
                    <button
                      onClick={() => onToggleFlag(card.id)}
                      className={`absolute top-4 right-4 p-2 rounded-lg transition-all ${card.flagged
                        ? 'text-green-600 bg-green-600/10'
                        : 'text-muted-foreground hover:text-green-600 hover:bg-green-600/10 opacity-0 group-hover:opacity-100'
                        }`}
                      title={card.flagged ? "Unflag term" : "Flag term"}
                    >
                      <Leaf size={20} fill={card.flagged ? "currentColor" : "none"} />
                    </button>
                    <div className="w-1/3 border-r pr-6">
                      <p className="font-medium text-foreground">{card.term}</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-muted-foreground">{card.definition}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Actions */}
            <div className="bg-card border rounded-xl p-5 shadow-sm space-y-3 sticky top-24">
              <button
                onClick={onStartFlashcards}
                className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors text-left group"
              >
                <div className="p-2.5 bg-primary/10 text-primary rounded-lg group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <BookOpen size={20} />
                </div>
                <div>
                  <div className="font-semibold">Flashcards</div>
                  <div className="text-xs text-muted-foreground">Review terms</div>
                </div>
              </button>

              <button
                onClick={onStartLearn}
                className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors text-left group"
              >
                <div className="p-2.5 bg-secondary text-secondary-foreground rounded-lg group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Brain size={20} />
                </div>
                <div>
                  <div className="font-semibold">Learn</div>
                  <div className="text-xs text-muted-foreground">Spaced repetition</div>
                </div>
              </button>

              {isPublicSource ? (
                <div className="pt-4 border-t">
                  <button
                    onClick={onSaveCopy}
                    className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-bold flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-primary/20"
                  >
                    <Plus size={18} />
                    Save a Copy
                  </button>
                  <p className="mt-2 text-[10px] text-center text-muted-foreground italic">
                    Log in to save this set permanently to your library.
                  </p>
                </div>
              ) : (
                <div className="pt-2 mt-2 border-t">
                  <div className="px-3 mb-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Visibility</div>
                  <div className="grid grid-cols-2 gap-2 p-1 bg-muted/50 rounded-xl">
                    {(['private', 'shared_link'] as const).map((v) => (
                      <button
                        key={v}
                        onClick={() => onShare(studySet.id, v)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${(studySet.visibility || 'private') === v
                          ? 'bg-background text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                          }`}
                      >
                        {v === 'private' ? 'Private' : 'Shared Link'}
                      </button>
                    ))}
                  </div>

                  {(studySet.visibility === 'shared_link' || studySet.visibility === 'public') && studySet.shareToken && (
                    <div className="mt-4 p-3 bg-primary/5 border border-primary/10 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                          <Share2 size={10} />
                          Share Link
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <input
                          readOnly
                          value={`${window.location.origin}/#/share/${studySet.shareToken}`}
                          className="flex-1 bg-background border rounded-lg px-2 py-1 text-[10px] font-mono select-all overflow-hidden text-ellipsis"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Stats */}
            {stats && stats.totalReviews > 0 && (() => {
              const masteryPercent = stats.totalCards > 0
                ? Math.round((stats.masteredCards / stats.totalCards) * 100)
                : 0;
              return (
              <div className="bg-card border rounded-xl p-5 shadow-sm sticky top-80">
                <h3 className="font-semibold mb-4">Your Progress</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="text-muted-foreground">Mastery</span>
                      <span className="font-medium">{masteryPercent}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary transition-all" style={{ width: `${masteryPercent}%` }} />
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {stats.masteredCards} of {stats.totalCards} cards mastered
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <div className="bg-muted/50 p-3 rounded-lg text-center">
                      <div className="text-xl font-bold text-green-500">{stats.masteredCards}</div>
                      <div className="text-xs text-muted-foreground uppercase tracking-wider">Mastered</div>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-lg text-center">
                      <div className="text-xl font-bold text-foreground">{stats.learningCards}</div>
                      <div className="text-xs text-muted-foreground uppercase tracking-wider">Learning</div>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-lg text-center">
                      <div className="text-xl font-bold text-foreground">{stats.accuracy}%</div>
                      <div className="text-xs text-muted-foreground uppercase tracking-wider">Accuracy</div>
                    </div>
                  </div>
                </div>
              </div>
              );
            })()}
          </div>
        </div>
      </main>
    </div>
  );
}
