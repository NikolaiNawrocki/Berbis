import { ImportData, FlashCard } from './types';

/**
 * Parse CSV content into flashcards
 * Expected format: "term,definition" per line
 */
export function parseCSV(content: string): ImportData | null {
  try {
    const lines = content.trim().split(/\r?\n/);

    if (lines.length === 0) return null;

    const cards: Array<{ term: string; definition: string }> = [];

    // Regex to match CSV fields, handling quotes
    // Matches: "quoted field" OR non-comma-field
    const csvRegex = /(?:^|,)(?:"([^"]*)"|([^,]*))/g;

    for (const line of lines) {
      if (!line.trim()) continue;

      const parts: string[] = [];
      let match;
      // Reset lastIndex for each line
      csvRegex.lastIndex = 0;

      while ((match = csvRegex.exec(line)) !== null) {
        // match[1] is quoted content, match[2] is unquoted
        parts.push(match[1] ? match[1].replace(/""/g, '"') : match[2] || '');
      }

      // Remove the empty match at the end if it exists (regex often returns one extra empty match)
      if (parts.length > 0 && line.endsWith(',')) {
        // keep it? unexpected for standard csv usually implies empty field.
        // minimalist approach: filter empty
      }

      // Simple fallback if regex fails or simple split is enough? 
      // Actually the regex above is a bit complex for a simple loop. 
      // Let's use a standard robust regex or a simple state machine if needed.
      // Trying the "split by comma but ignore commas in quotes" approach:

      const row: string[] = [];
      let current = '';
      let inQuote = false;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuote && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuote = !inQuote;
          }
        } else if (char === ',' && !inQuote) {
          row.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      row.push(current.trim());

      if (row.length >= 2) {
        cards.push({
          term: row[0],
          definition: row.slice(1).join(', '), // Re-join rest if intended, or just take index 1
        });
      }
    }

    if (cards.length === 0) return null;

    return {
      title: 'Imported Set',
      cards,
    };
  } catch (error) {
    console.error('CSV parse error:', error);
    return null;
  }
}

/**
 * Parse tab-separated content (copy-paste from spreadsheet)
 * Expected format: "term\tdefinition" per line
 */
export function parseTSV(content: string): ImportData | null {
  try {
    const lines = content.trim().split('\n');

    if (lines.length === 0) return null;

    const cards: Array<{ term: string; definition: string }> = [];

    for (const line of lines) {
      if (!line.trim()) continue;

      const parts = line.split('\t').map(p => p.trim());

      if (parts.length >= 2) {
        cards.push({
          term: parts[0],
          definition: parts[1],
        });
      }
    }

    if (cards.length === 0) return null;

    return {
      title: 'Imported Set',
      cards,
    };
  } catch (error) {
    console.error('TSV parse error:', error);
    return null;
  }
}

/**
 * Parse manual text input (one card per line, term and definition separated by | or :)
 * Examples:
 *   "photosynthesis | process by which plants make food"
 *   "mitosis: cell division that produces identical daughter cells"
 */
export function parseManualText(content: string): ImportData | null {
  try {
    const lines = content.trim().split('\n');

    if (lines.length === 0) return null;

    const cards: Array<{ term: string; definition: string }> = [];

    for (const line of lines) {
      if (!line.trim()) continue;

      // Try pipe separator first, then colon
      let separator = line.includes('|') ? '|' : ':';
      const parts = line.split(separator).map(p => p.trim());

      if (parts.length >= 2) {
        cards.push({
          term: parts[0],
          definition: parts.slice(1).join(separator),
        });
      }
    }

    if (cards.length === 0) return null;

    return {
      title: 'Imported Set',
      cards,
    };
  } catch (error) {
    console.error('Manual text parse error:', error);
    return null;
  }
}

/**
 * Parse Quizlet PDF copy-paste format
 * Handles numbered entries like "1. term definition"
 * Strips headers, Quizlet URLs, and page numbers (e.g. "1 / 4")
 */
export function parseQuizletPDF(content: string): ImportData | null {
  try {
    const lines = content.split(/\r?\n/);
    const cards: Array<{ term: string; definition: string }> = [];

    // Heuristic for the provided format:
    // Some lines are headers like "Tema 4 (25) Total"
    // Some are URLs "Study online at..."
    // Some are numbered "1. term: definition"
    // Some are page numbers "1 / 4"

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      // Skip noise
      if (trimmed.includes('quizlet.com')) continue;
      if (trimmed.toLowerCase().startsWith('study online at')) continue;
      if (/^\d+\s*\/\s*\d+$/.test(trimmed)) continue;
      if (/^Tema\s+\d+/.test(trimmed)) continue; // Specific header in user example
      if (trimmed.toLowerCase().endsWith('total') && trimmed.includes('(')) continue;

      // Match "1. term: definition" or "1. term definition"
      // Looking for digits followed by a dot
      const numberedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
      if (numberedMatch) {
        const entry = numberedMatch[1].trim();

        // Try splitting by the first colon
        if (entry.includes(':')) {
          const firstColonIndex = entry.indexOf(':');
          const term = entry.substring(0, firstColonIndex).trim();
          const definition = entry.substring(firstColonIndex + 1).trim();

          if (term && definition) {
            cards.push({ term, definition });
            continue;
          }
        }

        // Fallback: splitting by tabs or multiple spaces (existing logic)
        const parts = entry.split(/\t|\s{2,}/).map(p => p.trim()).filter(Boolean);
        if (parts.length >= 2) {
          cards.push({
            term: parts[0],
            definition: parts.slice(1).join(' '),
          });
          continue;
        }

        // Last resort: simple space split if there's only one space between two "chunks"
        // But for "1. actual: current", the colon split above should have worked.
      }
    }

    if (cards.length === 0) return null;

    return {
      title: 'Imported Quizlet Set',
      cards,
    };
  } catch (error) {
    console.error('Quizlet PDF parse error:', error);
    return null;
  }
}

/**
 * Detect if content looks like a Quizlet PDF copy
 */
function looksLikeQuizletPDF(content: string): boolean {
  const lines = content.trim().split(/\r?\n/);
  // Check for Quizlet URL or numbered lines pattern
  const hasQuizletUrl = lines.some(l => /quizlet\.com/i.test(l));
  const numberedLines = lines.filter(l => /^\d+\.\s/.test(l.trim()));
  const hasPageNumbers = lines.some(l => /^\d+\s*\/\s*\d+$/.test(l.trim()));

  // Strong signal: has quizlet URL + numbered lines
  if (hasQuizletUrl && numberedLines.length >= 2) return true;
  // Also match: numbered lines + page numbers (PDF pagination)
  if (numberedLines.length >= 3 && hasPageNumbers) return true;

  return false;
}

/**
 * Auto-detect format and parse
 */
export function autoParseImport(content: string, filename?: string): ImportData | null {
  // Check file extension
  if (filename?.endsWith('.csv')) {
    return parseCSV(content);
  }
  if (filename?.endsWith('.tsv') || filename?.endsWith('.txt')) {
    return parseTSV(content);
  }

  // Check for Quizlet PDF format first (before other detections)
  if (looksLikeQuizletPDF(content)) {
    const result = parseQuizletPDF(content);
    if (result) return result;
  }

  // Try to auto-detect based on content
  if (content.includes('\t')) {
    const result = parseTSV(content);
    if (result) return result;
  }

  if (content.includes(',')) {
    const result = parseCSV(content);
    if (result) return result;
  }

  // Fall back to manual text format
  return parseManualText(content);
}

/**
 * Generate a unique ID for a card
 */
export function generateCardId(): string {
  return `card_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Generate a unique ID for a set
 */
export function generateSetId(): string {
  return `set_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Export set to CSV format
 */
export function exportToCSV(cards: FlashCard[]): string {
  return cards.map(card => `${card.term},${card.definition}`).join('\n');
}

/**
 * Export set to JSON format
 */
export function exportToJSON(
  title: string,
  description: string | undefined,
  cards: FlashCard[]
): string {
  return JSON.stringify(
    {
      title,
      description,
      cards: cards.map(({ term, definition }) => ({ term, definition })),
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
}
