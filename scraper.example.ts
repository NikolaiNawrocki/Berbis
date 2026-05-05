/**
 * ⚠️ EDUCATIONAL EXAMPLE ONLY ⚠️
 * 
 * This file demonstrates how one MIGHT scrape Quizlet sets if it were legal.
 * 
 * IMPORTANT LEGAL NOTICE:
 * - Quizlet's Terms of Service PROHIBIT automated scraping
 * - This violates their ToS and could result in account termination or legal action
 * - Quizlet's official API is available for approved partners only
 * - This code is provided for EDUCATIONAL UNDERSTANDING ONLY
 * 
 * DO NOT USE THIS CODE IN PRODUCTION.
 * 
 * Instead, use legal alternatives:
 * - Manual copy/paste from Quizlet to this app
 * - CSV export if Quizlet provides it
 * - Asking users to manually recreate sets
 * - Using Quizlet's official API if you're an approved partner
 * 
 * Why this doesn't work reliably anyway:
 * - Quizlet uses JavaScript rendering (needs headless browser)
 * - They have bot detection and rate limiting
 * - HTML structure changes frequently, breaking scraper
 * - CORS policies prevent client-side scraping
 * - Would need server-side proxy to bypass CORS
 */

import { ImportData } from '../types';

/**
 * THEORETICAL EXAMPLE: How client-side scraping might work
 * (Doesn't actually work due to CORS)
 */
export async function scrapeQuizletSet_CLIENT_SIDE_EXAMPLE(
  setUrl: string
): Promise<ImportData | null> {
  try {
    // Extract set ID from URL
    // e.g., https://quizlet.com/123456789/biology-terms-flash-cards/
    const match = setUrl.match(/quizlet\.com\/(\d+)\//);
    if (!match) throw new Error('Invalid Quizlet URL');

    const setId = match[1];

    // ❌ This will FAIL due to CORS policy
    const response = await fetch(`https://quizlet.com/${setId}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0...',
      },
    });

    const html = await response.text();

    // Would need to parse HTML to extract:
    // - Set title
    // - Terms and definitions from the DOM
    // But Quizlet renders content with JS, so you'd get empty containers

    return null; // This doesn't work
  } catch (error) {
    console.error('Scraping failed (as expected):', error);
    return null;
  }
}

/**
 * THEORETICAL EXAMPLE: How server-side scraping might work
 * (Would need backend + headless browser)
 */
export const SCRAPER_BACKEND_EXAMPLE = `
// ⚠️ EXAMPLE ONLY - DO NOT USE ⚠️
// This would require a Node.js backend

import puppeteer from 'puppeteer';

async function scrapeQuizletSet(setUrl: string) {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  
  // Set a realistic user agent to avoid detection
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64)...');
  
  // Navigate to the Quizlet set
  await page.goto(setUrl, { waitUntil: 'networkidle2' });
  
  // Wait for content to load
  await page.waitForSelector('.SetPageTerms-term');
  
  // Extract data
  const data = await page.evaluate(() => {
    const title = document.querySelector('.SetPage-title')?.textContent || '';
    const description = document.querySelector('.SetPage-description')?.textContent || '';
    
    const termElements = document.querySelectorAll('.SetPageTerms-term');
    const cards = Array.from(termElements).map(el => {
      const term = el.querySelector('.TermText')?.textContent || '';
      const definition = el.querySelector('.TermText:nth-child(2)')?.textContent || '';
      return { term, definition };
    });
    
    return { title, description, cards };
  });
  
  await browser.close();
  return data;
}

// Issues with this approach:
// 1. Violates Quizlet ToS
// 2. Requires backend infrastructure
// 3. Puppeteer is slow and resource-intensive
// 4. Quizlet can detect and block headless browsers
// 5. Selectors break when Quizlet updates their UI
// 6. Rate limiting and IP bans
// 7. Legal liability
`;

/**
 * LEGAL ALTERNATIVE: Manual import instructions
 */
export const MANUAL_IMPORT_INSTRUCTIONS = `
HOW TO LEGALLY IMPORT QUIZLET SETS:

1. Open your Quizlet set in a browser
2. Copy the terms and definitions:
   - Option A: Copy to spreadsheet, export as CSV
   - Option B: Copy-paste into text editor, format as:
     term | definition
     term | definition
   - Option C: Use Quizlet's export feature (if available)

3. Paste the content into Berbis's import box

FORMAT OPTIONS:
- CSV: "term,definition" (one per line)
- TSV: "term[TAB]definition" (from spreadsheet)
- Manual: "term | definition" or "term: definition"

EXAMPLE:
photosynthesis | process by which plants convert light to energy
mitosis | cell division producing two identical daughter cells
DNA | deoxyribonucleic acid, carries genetic information
`;

/**
 * Why we can't use Quizlet's API
 */
export const QUIZLET_API_LIMITATIONS = `
QUIZLET API STATUS (as of 2024):

Quizlet HAD a public API but DISCONTINUED it in 2022.

Previous API features (no longer available):
- Search public sets
- Get set details
- Get user data
- Create/modify sets (premium only)

Current situation:
- No public API access
- Partnership program for educational institutions only
- Must apply and be approved
- Typical approval process takes weeks/months
- Usually requires being an established edu platform

For individual developers:
❌ Cannot get API access
✅ Can manually recreate sets
✅ Can encourage users to manually enter data
✅ Can build generic flashcard app (like this one!)
`;

export default {
  MANUAL_IMPORT_INSTRUCTIONS,
  QUIZLET_API_LIMITATIONS,
  SCRAPER_BACKEND_EXAMPLE,
};
