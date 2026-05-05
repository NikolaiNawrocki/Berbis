import React, { useState } from 'react';
import { Leaf } from 'lucide-react';
import { FlashCard } from './types';

interface FlashcardProps {
  card: FlashCard;
  isFlipped?: boolean;
  onFlip?: () => void;
  onToggleFlag?: (cardId: string) => void;
  className?: string;
  frontSide?: 'term' | 'definition';
}

export function Flashcard({
  card,
  isFlipped = false,
  onFlip,
  onToggleFlag,
  className = '',
  frontSide = 'term'
}: FlashcardProps) {
  const [localFlipped, setLocalFlipped] = useState(false);

  const flipped = onFlip ? isFlipped : localFlipped;
  const handleFlip = () => {
    if (onFlip) {
      onFlip();
    } else {
      setLocalFlipped(!localFlipped);
    }
  };

  return (
    <div
      className={`relative w-full h-96 cursor-pointer perspective-1000 ${className}`}
      onClick={handleFlip}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          handleFlip();
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Flashcard: ${flipped ? (frontSide === 'term' ? card.definition : card.term) : (frontSide === 'term' ? card.term : card.definition)}. Press space or enter to flip.`}
    >
      <div
        className={`relative w-full h-full transition-all duration-500 transform-style-3d ${flipped ? 'rotate-y-180' : ''
          }`}
        style={{
          transformStyle: 'preserve-3d',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* Front of card (Term) */}
        <div
          className="absolute inset-0 backface-hidden bg-card rounded-2xl shadow-lg border border-border flex flex-col items-center justify-center p-8"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-4 font-body">
            {frontSide === 'term' ? 'Term' : 'Definition'}
          </div>
          {onToggleFlag && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleFlag(card.id);
              }}
              className={`absolute top-4 right-4 p-2 rounded-lg transition-all ${card.flagged
                ? 'text-green-600 bg-green-600/10'
                : 'text-muted-foreground hover:text-green-600 hover:bg-green-600/10'
                }`}
              title={card.flagged ? "Unflag term" : "Flag term"}
            >
              <Leaf size={24} fill={card.flagged ? "currentColor" : "none"} />
            </button>
          )}
          <div className="text-3xl md:text-4xl font-display font-semibold text-card-foreground text-center">
            {frontSide === 'term' ? card.term : card.definition}
          </div>
          <div className="absolute bottom-6 text-sm text-muted-foreground/60 font-body">
            Click or press space to flip
          </div>
        </div>

        {/* Back of card (Definition) */}
        <div
          className="absolute inset-0 backface-hidden bg-primary rounded-2xl shadow-lg flex flex-col items-center justify-center p-8 border border-primary"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <div className="text-xs uppercase tracking-wider text-primary-foreground/80 mb-4 font-body">
            {frontSide === 'term' ? 'Definition' : 'Term'}
          </div>
          {onToggleFlag && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleFlag(card.id);
              }}
              className={`absolute top-4 right-4 p-2 rounded-lg transition-all ${card.flagged
                ? 'text-primary-foreground bg-primary-foreground/20'
                : 'text-primary-foreground/60 hover:text-primary-foreground hover:bg-primary-foreground/20'
                }`}
              title={card.flagged ? "Unflag term" : "Flag term"}
            >
              <Leaf size={24} fill={card.flagged ? "currentColor" : "none"} />
            </button>
          )}
          <div className="text-2xl md:text-3xl font-body font-medium text-primary-foreground text-center leading-relaxed">
            {frontSide === 'term' ? card.definition : card.term}
          </div>
          <div className="absolute bottom-6 text-sm text-primary-foreground/60 font-body">
            Click or press space to flip
          </div>
        </div>
      </div>
    </div>
  );
}
