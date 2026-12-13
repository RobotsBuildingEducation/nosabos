// src/hooks/useNotesStore.js
import { create } from "zustand";

// Note structure:
// {
//   id: string,
//   lessonTitle: { en: string, es: string },
//   cefrLevel: string (A1-C2),
//   example: string (in target language),
//   summary: string (in support language),
//   targetLang: string,
//   supportLang: string,
//   createdAt: number (timestamp),
//   moduleType: 'flashcard' | 'vocabulary' | 'grammar'
// }

const STORAGE_KEY = "nosabo_notes";
let doneAnimationTimer = null;
let doneAnimationRestartTimer = null;
let lockInTimer = null;
let lockInSeq = 0;

// Load notes from localStorage
const loadNotes = () => {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

// Save notes to localStorage
const saveNotes = (notes) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch (e) {
    console.error("Failed to save notes:", e);
  }
};

const useNotesStore = create((set, get) => ({
  notes: loadNotes(),

  // Button states for action bar
  isLoading: false,
  isDone: false,

  // Add a new note
  addNote: (note) => {
    const newNote = {
      ...note,
      id: `note-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: Date.now(),
    };
    const updated = [newNote, ...get().notes];
    saveNotes(updated);
    set({ notes: updated });
    return newNote;
  },

  // Remove a note by id
  removeNote: (id) => {
    const updated = get().notes.filter((n) => n.id !== id);
    saveNotes(updated);
    set({ notes: updated });
  },

  // Clear all notes
  clearNotes: () => {
    saveNotes([]);
    set({ notes: [] });
  },

  // Clear notes for a specific language only
  clearNotesForLanguage: (targetLang) => {
    const updated = get().notes.filter((n) => n.targetLang !== targetLang);
    saveNotes(updated);
    set({ notes: updated });
  },

  // Get notes filtered by language
  getNotesForLanguage: (targetLang) => {
    return get().notes.filter((n) => n.targetLang === targetLang);
  },

  // Set loading state (for border animation)
  setLoading: (loading) => set({ isLoading: loading }),

  // Set done state (for the capture celebration)
  setDone: (done) => set({ isDone: done }),

  // The companion-memory payoff: a slip passed its follow-up check and is
  // "locked in". Replays the crystal gather and holds a caption for the app
  // shell to render. { id, concept, count } | null.
  lockInCelebration: null,
  triggerLockInCelebration: ({ concept = "", count = 1 } = {}) => {
    lockInSeq += 1;
    if (lockInTimer) clearTimeout(lockInTimer);
    set({
      lockInCelebration: {
        id: lockInSeq,
        concept: String(concept || "").slice(0, 80),
        count: Math.max(1, Number(count) || 1),
      },
    });
    get().triggerDoneAnimation();
    lockInTimer = setTimeout(() => {
      lockInTimer = null;
      set({ lockInCelebration: null });
    }, 4200);
  },

  // Trigger the capture celebration. The 3.07s window lets the extended
  // crystal gather finish, then holds the bright state for about 300ms.
  triggerDoneAnimation: () => {
    const beginAnimation = () => {
      doneAnimationRestartTimer = null;
      if (doneAnimationTimer) clearTimeout(doneAnimationTimer);
      set({ isLoading: false, isDone: true });
      doneAnimationTimer = setTimeout(() => {
        doneAnimationTimer = null;
        set({ isDone: false });
      }, 3070);
    };

    if (doneAnimationRestartTimer) {
      clearTimeout(doneAnimationRestartTimer);
      doneAnimationRestartTimer = null;
    }

    // A second capture can arrive while the previous celebration is still
    // active (some exercises save and render feedback in the same turn).
    // Briefly unmount the animation before restarting it so every capture gets
    // the complete shard-gather sequence and its own full timeout.
    if (get().isDone) {
      set({ isLoading: false, isDone: false });
      doneAnimationRestartTimer = setTimeout(beginAnimation, 0);
      return;
    }

    beginAnimation();
  },
}));

export default useNotesStore;
export { useNotesStore };
