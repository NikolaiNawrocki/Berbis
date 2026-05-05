import React, { useState, useRef } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { autoParseImport, generateSetId, generateCardId } from './parser';
import { StudySet } from './types';

interface ImportSetProps {
  onImport: (studySet: StudySet) => void;
  onCancel: () => void;
}

export function ImportSet({ onImport, onCancel }: ImportSetProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [importText, setImportText] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTextImport = () => {
    setError('');

    if (!title.trim()) {
      setError('Please enter a title for your set');
      return;
    }

    if (!importText.trim()) {
      setError('Please paste or type your flashcard content');
      return;
    }

    const parsed = autoParseImport(importText);

    if (!parsed || parsed.cards.length === 0) {
      setError(
        'Could not parse flashcards. Please use one of these formats:\n' +
        '• CSV: term,definition\n' +
        '• Manual: term | definition\n' +
        '• Tab-separated (from spreadsheet)'
      );
      return;
    }

    const studySet: StudySet = {
      id: generateSetId(),
      title: title.trim(),
      description: description.trim() || undefined,
      cards: parsed.cards.map((card: { term: string; definition: string }) => ({
        id: generateCardId(),
        term: card.term,
        definition: card.definition,
      })),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    onImport(studySet);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setImportText(content);

      // Auto-set title from filename if empty
      if (!title.trim()) {
        const filename = file.name.replace(/\.(csv|tsv|txt)$/i, '');
        setTitle(filename);
      }
    };
    reader.onerror = () => {
      setError('Failed to read file');
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground mb-2">
            Create New Set
          </h1>
          <p className="text-muted-foreground">
            Import data to create a new flashcard set
          </p>
        </div>

        <div className="bg-card border rounded-2xl shadow-sm overflow-hidden">
          <div className="p-6 md:p-8 space-y-6">

            {/* Title & Description */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Title <span className="text-destructive">*</span></label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Biology Chapter 3"
                  className="w-full px-4 py-2.5 bg-background border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Description (optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description of this set..."
                  className="w-full px-4 py-2.5 bg-background border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                />
              </div>
            </div>

            <div className="border-t" />

            {/* Import Method */}
            <div>
              <label className="block text-sm font-medium mb-3">Import Content</label>

              <div className="bg-muted/50 rounded-xl p-4 mb-4 border border-dashed border-muted-foreground/25">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.tsv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-8 flex flex-col items-center justify-center text-muted-foreground hover:text-primary transition-colors gap-2"
                >
                  <div className="p-3 bg-background rounded-full shadow-sm">
                    <Upload size={20} />
                  </div>
                  <span className="text-sm font-medium">Click to upload CSV or TXT</span>
                </button>
              </div>

              <div className="relative">
                <div className="absolute top-3 left-3 px-2 py-0.5 bg-muted rounded text-[10px] font-mono text-muted-foreground uppercase tracking-wide">
                  Raw Text
                </div>
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={`term | definition\nterm | definition`}
                  rows={8}
                  className="w-full px-4 pt-10 pb-4 bg-muted/30 border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none font-mono text-sm"
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2 ml-1">
                Supported formats: CSV, Tab-separated, "term | definition", or numbered Quizlet lists (Cmd+A from PDF)
              </p>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-3 p-3 bg-destructive/10 text-destructive text-sm rounded-lg">
                <AlertCircle size={18} />
                <span className="font-medium">{error}</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={onCancel}
                className="flex-1 px-4 py-2.5 border border-input rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors font-medium text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleTextImport}
                className="flex-1 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium text-sm shadow-sm"
              >
                createSet
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
