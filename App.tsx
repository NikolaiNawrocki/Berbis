import React, { useState, useEffect } from 'react';
import { Plus, GraduationCap, LogIn, LogOut, User, Sparkles } from 'lucide-react';
import { StudySet, LeitnerProgress } from './types';
import { useLocalStorage } from './useLocalStorage';
import { SetList } from './SetList';
import { SetDetail } from './SetDetail';
import { ImportSet } from './ImportSet';
import { EditSet } from './EditSet';
import { FlashcardMode } from './FlashcardMode';
import { LearnMode } from './LearnMode';
import { ThemeToggle } from './ThemeToggle';
import { useAuth } from './AuthContext';
import { AuthOverlay } from './AuthOverlay';

const API_URL = 'http://localhost:5001/api';

type View = 'home' | 'import' | 'setDetail' | 'edit' | 'flashcards' | 'learn';

function App() {
  const { user, token, logout } = useAuth();
  const [showAuth, setShowAuth] = useState(false);
  const [localSets, setLocalSets] = useLocalStorage<StudySet[]>('berbis_sets', []);
  const [backendSets, setBackendSets] = useState<StudySet[]>([]);
  const [publicSet, setPublicSet] = useState<StudySet | null>(null);
  const [progress, setProgress] = useLocalStorage<Record<string, LeitnerProgress>>(
    'berbis_progress',
    {}
  );
  const [currentView, setCurrentView] = useState<View>('home');
  const [selectedSet, setSelectedSet] = useState<StudySet | null>(null);
  const [loading, setLoading] = useState(false);

  const sets = user ? backendSets : localSets;

  // Migration from FlashLearn to Berbis
  useEffect(() => {
    const oldSets = localStorage.getItem('flashlearn_sets');
    if (oldSets && localSets.length === 0) {
      try {
        const parsed = JSON.parse(oldSets);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLocalSets(parsed);
        }
      } catch (e) {
        console.error('Failed to migrate sets', e);
      }
    }

    const oldProgress = localStorage.getItem('flashlearn_progress');
    if (oldProgress && Object.keys(progress).length === 0) {
      try {
        const parsed = JSON.parse(oldProgress);
        if (Object.keys(parsed).length > 0) {
          setProgress(parsed);
        }
      } catch (e) {
        console.error('Failed to migrate progress', e);
      }
    }
  }, []);

  // Handle share links
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#/share/')) {
      const token = hash.replace('#/share/', '');
      setLoading(true);
      fetch(`${API_URL}/sets/shared/${token}`)
        .then(res => res.json())
        .then(data => {
          if (data.error) throw new Error(data.error);
          setPublicSet(data);
          setSelectedSet(data);
          setCurrentView('setDetail');
          setLoading(false);
        })
        .catch(err => {
          console.error('Failed to fetch shared set', err);
          setLoading(false);
          window.location.hash = '';
        });
    }
  }, []);

  // Fetch sets from backend when logged in
  useEffect(() => {
    if (user && token) {
      setLoading(true);
      fetch(`${API_URL}/sets`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => {
          if (!res.ok) throw new Error('Failed to fetch sets');
          return res.json();
        })
        .then(data => {
          if (Array.isArray(data)) {
            setBackendSets(data);
          } else {
            console.error('Invalid sets data received:', data);
            setBackendSets([]);
          }
          setLoading(false);
        })
        .catch(err => {
          console.error('Failed to fetch sets', err);
          setLoading(false);
        });
    }
  }, [user, token]);

  const handleImport = async (studySet: StudySet) => {
    if (user && token) {
      try {
        const res = await fetch(`${API_URL}/sets`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(studySet)
        });
        const newSet = await res.json();
        setBackendSets([newSet, ...backendSets]);
      } catch (err) {
        console.error('Failed to save set', err);
      }
    } else {
      setLocalSets([...localSets, studySet]);
    }
    setCurrentView('home');
  };

  const handleUpdateSet = async (updatedSet: StudySet, shouldNavigate = true) => {
    if (user && token) {
      try {
        const res = await fetch(`${API_URL}/sets/${updatedSet.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(updatedSet)
        });
        const savedSet = await res.json();
        setBackendSets(backendSets.map((s) => (s.id === savedSet.id ? savedSet : s)));
        setSelectedSet(savedSet);
      } catch (err) {
        console.error('Failed to update set', err);
      }
    } else {
      setLocalSets(localSets.map((s) => (s.id === updatedSet.id ? updatedSet : s)));
      setSelectedSet(updatedSet);
    }

    if (shouldNavigate) {
      setCurrentView('setDetail');
    }
  };

  const handleDeleteSet = async (setId: string) => {
    if (user && token) {
      try {
        await fetch(`${API_URL}/sets/${setId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
        setBackendSets(backendSets.filter((s) => s.id !== setId));
      } catch (err) {
        console.error('Failed to delete set', err);
      }
    } else {
      setLocalSets(localSets.filter((s) => s.id !== setId));
    }

    const newProgress = { ...progress };
    delete newProgress[setId];
    setProgress(newProgress);

    if (selectedSet?.id === setId) {
      setSelectedSet(null);
      setCurrentView('home');
    }
  };

  const handleSelectSet = (set: StudySet) => {
    setSelectedSet(set);
    setCurrentView('setDetail');
  };

  const handleToggleFlag = async (cardId: string) => {
    if (!selectedSet) return;

    const updatedCards = selectedSet.cards.map(card =>
      card.id === cardId ? { ...card, flagged: !card.flagged } : card
    );
    const updatedSet = { ...selectedSet, cards: updatedCards, updatedAt: Date.now() };

    await handleUpdateSet(updatedSet, false);
  };

  const handleShare = async (setId: string, visibility: 'private' | 'shared_link' | 'public') => {
    if (user && token) {
      try {
        const res = await fetch(`${API_URL}/sets/${setId}/share`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ visibility })
        });
        const updatedSet = await res.json();
        setBackendSets(backendSets.map(s => s.id === updatedSet.id ? updatedSet : s));
        if (selectedSet?.id === updatedSet.id) {
          setSelectedSet(updatedSet);
        }
      } catch (err) {
        console.error('Failed to update sharing', err);
      }
    }
  };

  const handleSaveSharedSetCopy = async () => {
    if (!publicSet) return;
    if (!user) {
      setShowAuth(true);
      return;
    }

    const { title, description, cards } = publicSet;
    await handleImport({
      ...publicSet,
      id: crypto.randomUUID(), // New ID for the copy
      title: `${title} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      visibility: 'private',
      shareToken: undefined
    });

    setPublicSet(null);
    window.location.hash = '';
  };

  const handleEditSet = () => {
    setCurrentView('edit');
  };

  const handleStartFlashcards = () => {
    setCurrentView('flashcards');
  };

  const handleStartLearn = () => {
    setCurrentView('learn');
  };

  const handleExitStudy = (newProgress?: LeitnerProgress) => {
    if (newProgress && selectedSet) {
      setProgress({ ...progress, [selectedSet.id]: newProgress });
    }
    setCurrentView('setDetail');
  };

  const handleBackToHome = () => {
    setSelectedSet(null);
    setCurrentView('home');
  };

  const handleImportSample = () => {
    const sampleSet: StudySet = {
      id: 'sample-biology',
      title: 'Biology 101',
      description: 'Introductory biology concepts including cell structure and basic processes.',
      cards: [
        { id: 'c1', term: 'photosynthesis', definition: 'process by which plants convert light energy into chemical energy' },
        { id: 'c2', term: 'mitosis', definition: 'type of cell division that produces two identical daughter cells' },
        { id: 'c3', term: 'DNA', definition: 'deoxyribonucleic acid that carries genetic instructions' },
        { id: 'c4', term: 'prokaryote', definition: 'single-celled organism without a nucleus' },
        { id: 'c5', term: 'eukaryote', definition: 'organism whose cells contain a nucleus and other organelles' },
        { id: 'c6', term: 'ATP', definition: 'adenosine triphosphate; main energy currency of cells' },
        { id: 'c7', term: 'enzyme', definition: 'protein that catalyzes biochemical reactions' },
        { id: 'c8', term: 'homeostasis', definition: 'maintenance of stable internal conditions in an organism' },
        { id: 'c9', term: 'osmosis', definition: 'movement of water across a semipermeable membrane' },
        { id: 'c10', term: 'diffusion', definition: 'movement of molecules from high to low concentration' },
        { id: 'c11', term: 'cellular respiration', definition: 'process that converts glucose into ATP' },
        { id: 'c12', term: 'chromosome', definition: 'structure of DNA and protein that contains genetic information' },
        { id: 'c13', term: 'gene', definition: 'sequence of DNA that codes for a specific protein' },
        { id: 'c14', term: 'mutation', definition: 'change in the DNA sequence of a gene' },
        { id: 'c15', term: 'evolution', definition: 'change in heritable characteristics of populations over time' }
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    handleImport(sampleSet);
  };

  // Auth & Sync Logic ends here. Below is the view rendering.

  const renderHeader = () => (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={handleBackToHome}>
          <div className="p-2 bg-primary/10 rounded-xl">
            <GraduationCap size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-display font-bold tracking-tight">Berbis</h1>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <ThemeToggle />

          <div className="h-6 w-px bg-border hidden sm:block mx-1"></div>

          {user ? (
            <div className="flex items-center gap-3">
              <div className="hidden md:flex flex-col items-end mr-1">
                <span className="text-xs font-bold text-foreground leading-none">{user.email.split('@')[0]}</span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-tight font-medium">Pro Account</span>
              </div>
              <button
                onClick={logout}
                className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                title="Log Out"
              >
                <LogOut size={20} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowAuth(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted rounded-xl transition-all"
            >
              <LogIn size={18} />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}

          <button
            onClick={() => setCurrentView('import')}
            className="px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl text-sm font-bold transition-all flex items-center gap-2 shadow-lg shadow-primary/20"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">New Set</span>
          </button>
        </div>
      </div>
    </header>
  );

  const renderGuestBanner = () => !user && currentView === 'home' && (
    <div className="mb-10 p-6 bg-gradient-to-r from-primary/10 to-transparent border border-primary/20 rounded-3xl relative overflow-hidden group">
      <div className="absolute -right-4 -top-4 text-primary/5 group-hover:text-primary/10 transition-colors rotate-12">
        <Sparkles size={120} />
      </div>
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h3 className="text-lg font-bold text-foreground mb-1 flex items-center gap-2">
            <User size={18} className="text-primary" />
            Guest Mode Active
          </h3>
          <p className="text-sm text-muted-foreground max-w-md">
            Your sets are saved locally. Sign in to sync them across devices and unlock future sharing features.
          </p>
        </div>
        <button
          onClick={() => setShowAuth(true)}
          className="px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-bold hover:scale-105 active:scale-95 transition-all w-fit"
        >
          Protect My Data
        </button>
      </div>
    </div>
  );

  // Main Render
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {showAuth && <AuthOverlay onClose={() => setShowAuth(false)} />}

      {currentView === 'home' ? (
        <>
          {renderHeader()}
          <main className="flex-1 container mx-auto px-4 py-8">
            <div className="mb-8">
              <h2 className="text-3xl font-display font-bold tracking-tight text-foreground mb-2">My Library</h2>
              <p className="text-muted-foreground">Manage and study your flashcard sets.</p>
            </div>

            {renderGuestBanner()}

            <SetList
              sets={sets}
              progressData={progress}
              onSelectSet={handleSelectSet}
              onDeleteSet={handleDeleteSet}
              onImportSample={handleImportSample}
            />
          </main>
        </>
      ) : currentView === 'import' ? (
        <ImportSet onImport={handleImport} onCancel={() => setCurrentView('home')} />
      ) : currentView === 'edit' && selectedSet ? (
        <EditSet
          studySet={selectedSet}
          onSave={handleUpdateSet}
          onCancel={() => setCurrentView('setDetail')}
        />
      ) : currentView === 'setDetail' && selectedSet ? (
        <>
          {renderHeader()}
          <SetDetail
            studySet={selectedSet}
            progress={progress[selectedSet.id]}
            onBack={handleBackToHome}
            onEdit={handleEditSet}
            onDeleteSet={handleDeleteSet}
            onStartFlashcards={handleStartFlashcards}
            onStartLearn={handleStartLearn}
            onToggleFlag={handleToggleFlag}
            onShare={handleShare}
            isPublicSource={!!publicSet}
            onSaveCopy={handleSaveSharedSetCopy}
          />
        </>
      ) : currentView === 'flashcards' && selectedSet ? (
        <FlashcardMode studySet={selectedSet} onExit={() => handleExitStudy()} onToggleFlag={handleToggleFlag} />
      ) : currentView === 'learn' && selectedSet ? (
        <LearnMode
          studySet={selectedSet}
          initialProgress={progress[selectedSet.id]}
          onExit={handleExitStudy}
          onToggleFlag={handleToggleFlag}
        />
      ) : null}

      <footer className="border-t py-8 mt-auto">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Built with React, TypeScript, and Tailwind CSS</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
