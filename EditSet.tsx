import React, { useState } from 'react';
import { Save, X, Plus, Trash2, AlertCircle } from 'lucide-react';
import { StudySet, FlashCard } from './types';
import { generateCardId } from './parser';

interface EditSetProps {
    studySet: StudySet;
    onSave: (updatedSet: StudySet) => void;
    onCancel: () => void;
}

export function EditSet({ studySet, onSave, onCancel }: EditSetProps) {
    const [title, setTitle] = useState(studySet.title);
    const [description, setDescription] = useState(studySet.description || '');
    const [cards, setCards] = useState<FlashCard[]>(studySet.cards);
    const [error, setError] = useState('');

    const handleAddCard = () => {
        setCards([
            ...cards,
            {
                id: generateCardId(),
                term: '',
                definition: '',
            },
        ]);
    };

    const handleUpdateCard = (id: string, field: 'term' | 'definition', value: string) => {
        setCards(
            cards.map((card) =>
                card.id === id ? { ...card, [field]: value } : card
            )
        );
    };

    const handleDeleteCard = (id: string) => {
        setCards(cards.filter((card) => card.id !== id));
    };

    const handleSave = () => {
        if (!title.trim()) {
            setError('Please enter a title');
            return;
        }

        if (cards.length === 0) {
            setError('Please add at least one card');
            return;
        }

        const hasEmptyCards = cards.some(
            (card) => !card.term.trim() || !card.definition.trim()
        );

        if (hasEmptyCards) {
            setError('Please fill in all terms and definitions');
            return;
        }

        const updatedSet: StudySet = {
            ...studySet,
            title: title.trim(),
            description: description.trim() || undefined,
            cards: cards,
            updatedAt: Date.now(),
        };

        onSave(updatedSet);
    };

    return (
        <div className="min-h-screen bg-background text-foreground py-12 px-4">
            <div className="max-w-4xl mx-auto">
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-display font-bold tracking-tight text-foreground mb-2">
                            Edit Set
                        </h1>
                        <p className="text-muted-foreground">
                            Update your flashcard set details and content
                        </p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={onCancel}
                            className="px-4 py-2 border border-input rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors font-medium text-sm flex items-center gap-2"
                        >
                            <X size={18} />
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium text-sm shadow-sm flex items-center gap-2"
                        >
                            <Save size={18} />
                            Save Changes
                        </button>
                    </div>
                </div>

                <div className="space-y-6">
                    {/* Set Details */}
                    <div className="bg-card border rounded-xl p-6 shadow-sm space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1.5">Title</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="w-full px-4 py-2.5 bg-background border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                                placeholder="Set title..."
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1.5">Description</label>
                            <input
                                type="text"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full px-4 py-2.5 bg-background border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                                placeholder="Description (optional)..."
                            />
                        </div>
                    </div>

                    {/* Cards */}
                    <div className="space-y-4">
                        {cards.map((card, index) => (
                            <div key={card.id} className="bg-card border rounded-xl p-4 shadow-sm flex gap-4 items-start group">
                                <div className="flex-none pt-3 text-muted-foreground font-mono text-sm w-6 text-center">
                                    {index + 1}
                                </div>
                                <div className="flex-1 grid md:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Term</label>
                                        <textarea
                                            value={card.term}
                                            onChange={(e) => handleUpdateCard(card.id, 'term', e.target.value)}
                                            rows={2}
                                            className="w-full px-3 py-2 bg-background border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none resize-none"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Definition</label>
                                        <textarea
                                            value={card.definition}
                                            onChange={(e) => handleUpdateCard(card.id, 'definition', e.target.value)}
                                            rows={2}
                                            className="w-full px-3 py-2 bg-background border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none resize-none"
                                        />
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDeleteCard(card.id)}
                                    className="flex-none p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                                    tabIndex={-1}
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        ))}
                    </div>

                    <button
                        onClick={handleAddCard}
                        className="w-full py-4 border-2 border-dashed border-border rounded-xl text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/5 transition-all flex items-center justify-center gap-2 font-medium"
                    >
                        <Plus size={20} />
                        Add Card
                    </button>
                </div>

                {error && (
                    <div className="fixed bottom-8 right-8 max-w-sm w-full bg-destructive text-destructive-foreground p-4 rounded-xl shadow-lg flex items-center gap-3 animate-in slide-in-from-bottom-5">
                        <AlertCircle size={20} />
                        <p className="font-medium">{error}</p>
                        <button
                            onClick={() => setError('')}
                            className="ml-auto p-1 hover:bg-primary/10 rounded-lg text-destructive-foreground"
                        >
                            <X size={16} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
