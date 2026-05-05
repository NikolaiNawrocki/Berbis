import React from 'react';
import { BookOpen, Brain, Trash2, Download } from 'lucide-react';
import { StudySet, LeitnerProgress } from './types';
import { getProgressStats } from './leitner';
import { exportToCSV, exportToJSON } from './parser';

interface SetListProps {
  sets: StudySet[];
  progressData: Record<string, LeitnerProgress>;
  onSelectSet: (set: StudySet) => void;
  onDeleteSet: (setId: string) => void;
  onImportSample?: () => void;
}

export function SetList({ sets, progressData, onSelectSet, onDeleteSet, onImportSample }: SetListProps) {
  const handleExport = (set: StudySet, format: 'csv' | 'json') => {
    const content =
      format === 'csv'
        ? exportToCSV(set.cards)
        : exportToJSON(set.title, set.description, set.cards);

    const blob = new Blob([content], {
      type: format === 'csv' ? 'text/csv' : 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${set.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!Array.isArray(sets) || sets.length === 0) {
    return (
      <div className="text-center py-20 bg-muted/30 rounded-3xl border border-dashed border-border">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6">
          <BookOpen size={32} className="text-primary" />
        </div>
        <h2 className="text-2xl font-display font-bold text-foreground mb-2">No study sets yet</h2>
        <p className="text-muted-foreground max-w-sm mx-auto mb-8">
          Create your first flashcard set to start learning efficiently with spaced repetition.
        </p>
        {onImportSample && (
          <button
            onClick={onImportSample}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm"
          >
            Try a Sample Set
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {sets.map((set) => {
        const progress = progressData[set.id];
        const stats = progress ? getProgressStats(progress) : null;

        return (
          <div
            key={set.id}
            onClick={() => onSelectSet(set)}
            className="group bg-card text-card-foreground rounded-xl border shadow-sm hover:shadow-soft-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden relative"
          >
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2 bg-primary/10 rounded-lg text-primary group-hover:bg-primary/20 transition-colors">
                  <Brain size={20} />
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleExport(set, 'csv');
                    }}
                    className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-foreground transition-colors"
                    title="Export CSV"
                  >
                    <Download size={16} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm('Delete this set? This cannot be undone.')) {
                        onDeleteSet(set.id);
                      }
                    }}
                    className="p-1.5 hover:bg-destructive/10 rounded-md text-muted-foreground hover:text-destructive transition-colors"
                    title="Delete set"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-display font-bold text-foreground mb-2 line-clamp-1 group-hover:text-primary transition-colors">
                {set.title}
              </h3>

              {set.description && (
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4 h-10">
                  {set.description}
                </p>
              )}
              {!set.description && <div className="h-10 mb-4" />}

              <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <BookOpen size={14} />
                  <span>{set.cards.length} cards</span>
                </div>
                {stats && (
                  <div className="flex items-center gap-1.5 text-primary">
                    <span>{stats.masteredCards}/{stats.totalCards} mastered</span>
                  </div>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            {stats && stats.totalReviews > 0 && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-muted">
                <div
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: `${(stats.masteredCards / stats.totalCards) * 100}%` }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
