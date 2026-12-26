// localStorage auto-save. Validates the shape and that the saved chapter/scene
// still exist, so editing the story never leaves a player stuck on a broken save.
import type { SaveState, Story } from './types';

const KEY = 'seowon.save.v1';

export function loadSave(story: Story): SaveState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as SaveState;
    if (s?.version !== 1 || !s.stats || !Array.isArray(s.history)) return null;
    const ch = story.chapters.find((c) => c.id === s.chapterId);
    const scene = ch?.scenes[s.sceneId];
    if (!ch || !scene) return null;
    if (s.phase === 'line' && !scene.lines[s.lineIndex]) return null;
    return s;
  } catch {
    return null;
  }
}

export function writeSave(s: SaveState): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...s, updatedAt: Date.now() }));
  } catch {
    // Storage full or blocked (private mode): the game keeps running unsaved.
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
