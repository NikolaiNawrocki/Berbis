# Berbis - Quick Setup Guide 🚀

## What You Just Got

A production-ready flashcard app with:
✅ Leitner spaced repetition system
✅ Flashcard & Learn modes
✅ CSV/manual import
✅ Export to JSON/CSV
✅ Mobile-friendly UI
✅ TypeScript + React + Tailwind

## 3-Step Setup

### 1️⃣ Install Dependencies
```bash
cd berbis
npm install
```

### 2️⃣ Run Development Server
```bash
npm run dev
```

Visit: http://localhost:5173

### 3️⃣ Test It Out
- Click "Import Set"
- Upload `examples/biology-sample.csv` OR paste:
  ```
  photosynthesis | process plants use to convert light to energy
  mitosis | cell division producing two identical cells
  DNA | genetic material in cells
  ```
- Click "Study" → Try both Flashcards and Learn modes

## What Makes This Special

### 🎯 School-Safe
- No Quizlet scraping (respects ToS)
- Legal import methods only
- Educational scraper example in code (for learning)

### 🧠 Smart Algorithm
- **Leitner system**: Cards you miss appear more often
- **5 boxes**: New → Learning → Reviewing → Mastered
- **Progress tracking**: Accuracy, reviews, mastered count

### 💼 Portfolio-Ready
- Clean TypeScript architecture
- Component-driven design
- Custom hooks (useLocalStorage)
- Utility functions (parser, leitner algorithm)
- Professional UI/UX

## File Structure Overview

```
berbis/
├── src/
│   ├── components/
│   │   ├── Flashcard.tsx       # Flip animation
│   │   ├── FlashcardMode.tsx   # Card review mode
│   │   ├── LearnMode.tsx       # Type-answer mode
│   │   ├── ImportSet.tsx       # Import interface
│   │   ├── SetList.tsx         # All sets view
│   │   └── SetDetail.tsx       # Study mode picker
│   ├── utils/
│   │   ├── leitner.ts          # Spaced repetition algorithm ⭐
│   │   ├── parser.ts           # CSV/manual import
│   │   └── scraper.example.ts  # Educational only
│   ├── hooks/
│   │   └── useLocalStorage.ts  # Persistent state
│   └── types/index.ts          # TypeScript definitions
├── examples/
│   └── biology-sample.csv      # Test data
└── README.md                   # Full docs
```

## Keyboard Shortcuts

**Flashcards:**
- `←` `→` Navigate cards
- `Space`/`Enter` Flip card

**Learn Mode:**
- `Enter` Submit answer / Next card

## Build for Production

```bash
npm run build        # Creates dist/ folder
npm run preview      # Test production build
```

Deploy `dist/` folder to:
- Vercel (recommended - drag & drop)
- Netlify
- GitHub Pages
- Any static host

## Show This Off

### For Class Projects
- Explain the Leitner algorithm (see `utils/leitner.ts`)
- Demo both study modes
- Show import flexibility (CSV, manual, TSV)

### For Interviews/Portfolio
- "Built spaced repetition system from scratch"
- "Implemented TypeScript + React best practices"
- "Created accessible, mobile-first UI"

### For Personal Use
- Import vocab from Google Sheets (copy → paste)
- Study for AP exams, SAT, language learning
- Export sets to back up your work

## Quick Customization Ideas

Want to personalize it?

**Easy:**
- Change colors in `tailwind.config.js` (primary palette)
- Swap fonts in `index.css` (@import line)
- Modify app name in `App.tsx` header

**Medium:**
- Add multiple choice mode (fork `LearnMode.tsx`)
- Image support in flashcards
- Dark mode toggle

**Advanced:**
- Firebase backend for cloud sync
- Collaborative sets
- Chrome extension version

## Troubleshooting

**"Module not found" error?**
→ Run `npm install` again

**Port 5173 already in use?**
→ Vite will auto-assign another port, check terminal

**Import not working?**
→ Check format in `utils/parser.ts` for examples

**Cards not saving?**
→ Check browser console, localStorage might be disabled

## Next Steps

1. **Read the code** - Start with `App.tsx`, follow the imports
2. **Try the example** - Use `biology-sample.csv`
3. **Import your own** - Make sets for actual studying
4. **Extend it** - Pick a feature from README "Future Enhancements"

---

**You're all set! 🎉**

Questions? Check:
- `README.md` for full docs
- Code comments (heavily documented)
- `utils/scraper.example.ts` for Quizlet context

**Built for learning. Built to last. Built by you (now).** 🚀
