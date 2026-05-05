# Berbis 🎓

A modern, intelligent flashcard application with spaced repetition learning. Built with React, TypeScript, and Tailwind CSS.

![Berbis](https://img.shields.io/badge/React-18.2-61DAFB?style=flat&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.2-3178C6?style=flat&logo=typescript)
![Tailwind](https://img.shields.io/badge/Tailwind-3.4-06B6D4?style=flat&logo=tailwindcss)

## ✨ Features

### 📚 Study Modes
- **Flashcards Mode**: Classic flip-card interface with keyboard navigation and shuffle
- **Learn Mode**: Active recall with typed answers and adaptive difficulty

### 🧠 Smart Learning
- **Leitner Spaced Repetition System**: Cards you struggle with appear more frequently
- **Progress Tracking**: Track accuracy, mastered cards, and total reviews
- **5-Box System**: Cards graduate through boxes as you master them

### 📥 Flexible Import
- **CSV Import**: Upload `.csv` files with term/definition pairs
- **Manual Paste**: Paste content in multiple formats:
  - `term | definition`
  - `term: definition`
  - `term,definition` (CSV format)
  - Tab-separated (copy from spreadsheet)

### 📤 Export Options
- Export sets to **CSV** or **JSON** for backup or sharing
- Preserve your progress and study data

### 🎨 Modern Design
- Clean, focused UI inspired by premium study tools
- Smooth animations and transitions
- Mobile-first, fully responsive design
- Keyboard-accessible (WCAG compliant)

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm

### Installation

```bash
# Clone or download the project
cd berbis

# Install dependencies
npm install

# Start development server
npm run dev
```

Visit `http://localhost:5173` in your browser.

### Build for Production

```bash
npm run build
npm run preview  # Preview production build
```

## 📖 How to Use

### 1. Import a Study Set

Click **"Import Set"** and choose a method:

**Option A: Upload a CSV File**
```csv
photosynthesis,process by which plants convert light to energy
mitosis,cell division producing two identical daughter cells
DNA,deoxyribonucleic acid carrying genetic information
```

**Option B: Paste Content Manually**
```
photosynthesis | process by which plants convert light to energy
mitosis | cell division producing two identical daughter cells
DNA | deoxyribonucleic acid carrying genetic information
```

**Option C: Copy from Spreadsheet**
- Copy two columns (term, definition) from Excel/Sheets
- Paste directly into Berbis
- Auto-detects tab-separated format

### 2. Study with Flashcards

- Click/tap cards to flip
- Navigate with arrow keys or buttons
- Shuffle for randomized review
- Track progress with the progress bar

**Keyboard Shortcuts:**
- `←` Previous card
- `→` Next card
- `Space`/`Enter` Flip card

### 3. Learn with Spaced Repetition

- Type definitions from memory
- Get immediate feedback
- Cards you miss return more frequently
- Master cards graduate to less frequent review

**The Leitner System:**
- **Box 1**: New/incorrect cards (reviewed most)
- **Box 2**: Correct once (reviewed often)
- **Box 3**: Correct twice (reviewed regularly)
- **Box 4**: Correct 3 times (reviewed weekly)
- **Box 5**: Mastered (reviewed rarely)

## 🏗️ Project Structure

```
berbis/
├── src/
│   ├── components/           # React components
│   │   ├── Flashcard.tsx    # Single flashcard with flip animation
│   │   ├── FlashcardMode.tsx # Flashcard study mode
│   │   ├── LearnMode.tsx    # Adaptive learning mode
│   │   ├── ImportSet.tsx    # Import interface
│   │   ├── SetList.tsx      # Study set list view
│   │   └── SetDetail.tsx    # Set detail and mode selection
│   ├── hooks/               # Custom React hooks
│   │   └── useLocalStorage.ts
│   ├── utils/               # Utility functions
│   │   ├── leitner.ts       # Spaced repetition algorithm
│   │   ├── parser.ts        # Import/export parsers
│   │   └── scraper.example.ts # Educational scraping example
│   ├── types/               # TypeScript definitions
│   │   └── index.ts
│   ├── App.tsx              # Main app component
│   ├── main.tsx             # Entry point
│   └── index.css            # Global styles
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── README.md
```

## 🔧 Tech Stack

- **React 18.2** - UI framework
- **TypeScript 5.2** - Type safety
- **Vite 5** - Build tool and dev server
- **Tailwind CSS 3.4** - Utility-first styling
- **Lucide React** - Icon library
- **localStorage** - Data persistence (no backend required)

## 🎯 Design Decisions

### Why Leitner Over SM-2?
The **Leitner system** is simpler to understand and implement while being highly effective:
- Easy to visualize (5 boxes vs complex intervals)
- Transparent algorithm (students can understand why cards repeat)
- Proven effectiveness for vocabulary and fact memorization
- Perfect for educational contexts

### Why localStorage?
- **Zero setup** - works immediately, no backend needed
- **Privacy** - data stays on your device
- **Offline** - works without internet
- **Simple** - easy to extend with cloud sync later

### Why No Quizlet Scraping?
Berbis respects intellectual property and Terms of Service:
- Quizlet's ToS prohibits automated scraping
- Their public API was discontinued in 2022
- Manual import is legal, ethical, and reliable
- See `src/utils/scraper.example.ts` for educational context

## 📱 Mobile Support

Berbis is fully mobile-responsive:
- Touch-friendly tap targets
- Swipe gesture support
- Optimized for phone and tablet screens
- Progressive Web App ready (can be extended)

## ♿ Accessibility

- Keyboard navigation throughout
- ARIA labels for screen readers
- High contrast text (WCAG AA compliant)
- Focus indicators on all interactive elements

## 🚧 Future Enhancements

Want to extend Berbis? Consider:

- **Cloud sync** with Firebase/Supabase
- **Collaborative sets** for study groups
- **Audio pronunciation** for language learning
- **Image support** in flashcards
- **Multiple choice mode** as alternative to typing
- **Study reminders** and daily goals
- **Chrome extension** for quick study sessions
- **Mobile app** with React Native

## 🤝 Contributing

This is a personal/educational project, but suggestions are welcome! Feel free to:
- Report bugs
- Suggest features
- Share your study sets (exported as JSON/CSV)

## 📄 License

MIT License - free to use, modify, and distribute.

Built with ❤️ for effective learning.

## 💡 Tips for Best Results

1. **Be consistent** - Study a little every day rather than cramming
2. **Be precise** - In Learn Mode, exact answers help reinforce memory
3. **Review regularly** - Even mastered cards need occasional review
4. **Make connections** - Add context to definitions when importing
5. **Use both modes** - Flashcards for familiarization, Learn for mastery

---

**Happy learning! 📚✨**

For questions or issues, check the code comments or create an issue.
