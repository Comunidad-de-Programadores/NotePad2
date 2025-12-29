import { useEffect, useRef, useCallback } from 'react';
import { useWorkspace } from '../contexts/WorkspaceProvider';
import type { Note } from '../types/note';

interface UseAutoSaveOptions {
  note: Note | null;
  enabled?: boolean;
  debounceMs?: number;
}

/**
 * Hook to automatically save notes to the file system with debounce
 */
export const useAutoSave = ({ note, enabled = true, debounceMs = 3000 }: UseAutoSaveOptions) => {
  const { setSaveStatus, fileSystemEnabled, isInitialized } = useWorkspace();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const previousNoteRef = useRef<Note | null>(null);
  const isSavingRef = useRef(false);

  const saveNote = useCallback(
    async (noteToSave: Note) => {
      if (!fileSystemEnabled || !isInitialized || isSavingRef.current) {
        return;
      }

      try {
        isSavingRef.current = true;
        setSaveStatus('saving');

        const result = await window.electronAPI?.fileSystem.saveNote(noteToSave);

        if (result && result.success) {
          setSaveStatus('saved');
        } else {
          console.error('Error saving note:', result?.error);
          setSaveStatus('error');
        }
      } catch (error) {
        console.error('Error saving note:', error);
        setSaveStatus('error');
      } finally {
        isSavingRef.current = false;
      }
    },
    [fileSystemEnabled, isInitialized, setSaveStatus]
  );

  useEffect(() => {
    if (!enabled || !note || !fileSystemEnabled || !isInitialized) {
      return;
    }

    // Check if note has actually changed
    const hasChanged =
      !previousNoteRef.current ||
      previousNoteRef.current.content !== note.content ||
      previousNoteRef.current.title !== note.title ||
      JSON.stringify(previousNoteRef.current.tags) !== JSON.stringify(note.tags) ||
      previousNoteRef.current.isFavorite !== note.isFavorite;

    if (!hasChanged) {
      return;
    }

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout for debounced save
    timeoutRef.current = setTimeout(() => {
      saveNote(note);
      previousNoteRef.current = note;
    }, debounceMs);

    // Cleanup
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [note, enabled, debounceMs, saveNote, fileSystemEnabled, isInitialized]);

  // Save immediately when component unmounts (page navigation)
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (note && fileSystemEnabled && isInitialized && !isSavingRef.current) {
        // Save immediately without debounce
        saveNote(note);
      }
    };
  }, [note, saveNote, fileSystemEnabled, isInitialized]);

  return {
    saveNow: () => note && saveNote(note),
  };
};
