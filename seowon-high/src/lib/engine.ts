// Pure story engine: every function takes a SaveState and returns a new one.
// No React, no storage, no payments — that keeps it easy to test and to reuse.
import type {
  Chapter, Choice, Effects, HistoryEntry, Line, Requirement, SaveState, Scene, Stats, Story,
} from './types';

const HISTORY_LIMIT = 300;

export function getChapter(story: Story, id: string): Chapter {
  const ch = story.chapters.find((c) => c.id === id);
  if (!ch) throw new Error(`Unknown chapter: ${id}`);
  return ch;
}

export function getScene(story: Story, chapterId: string, sceneId: string): Scene {
  const sc = getChapter(story, chapterId).scenes[sceneId];
  if (!sc) throw new Error(`Unknown scene: ${chapterId}/${sceneId}`);
  return sc;
}

export function currentScene(story: Story, s: SaveState): Scene {
  return getScene(story, s.chapterId, s.sceneId);
}

export function currentLine(story: Story, s: SaveState): Line | null {
  if (s.lineIndex < 0) return null;
  return currentScene(story, s).lines[s.lineIndex] ?? null;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function applyEffects(stats: Stats, flags: string[], fx: Effects | undefined): { stats: Stats; flags: string[] } {
  if (!fx) return { stats, flags };
  const next: Stats = {
    reputation: clamp(stats.reputation + (fx.reputation ?? 0), 0, 100),
    charisma: clamp(stats.charisma + (fx.charisma ?? 0), 0, 100),
    coins: Math.max(0, stats.coins + (fx.coins ?? 0)),
    affection: { ...stats.affection },
  };
  for (const [k, v] of Object.entries(fx.affection ?? {})) {
    const key = k as keyof Stats['affection'];
    next.affection[key] = clamp(next.affection[key] + (v ?? 0), 0, 100);
  }
  const nextFlags = fx.setFlags?.length ? Array.from(new Set([...flags, ...fx.setFlags])) : flags;
  return { stats: next, flags: nextFlags };
}

function lineVisible(line: Line, flags: string[]): boolean {
  if (!line.ifFlag) return true;
  return line.ifFlag.startsWith('!') ? !flags.includes(line.ifFlag.slice(1)) : flags.includes(line.ifFlag);
}

function pushHistory(history: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  const next = [...history, entry];
  return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next;
}

/** Show line `index` of the current scene: apply its visuals, effects and history. */
function showLine(story: Story, s: SaveState, index: number): SaveState {
  const line = currentScene(story, s).lines[index];
  // Coin rewards are only paid the first time a chapter is read.
  const rereading = s.completedChapters.includes(s.chapterId);
  const fx = line.effects && rereading ? { ...line.effects, coins: 0 } : line.effects;
  const { stats, flags } = applyEffects(s.stats, s.flags, fx);
  return {
    ...s,
    lineIndex: index,
    phase: 'line',
    stats,
    flags,
    view: {
      background: line.background ?? s.view.background,
      stage: line.stage ?? s.view.stage,
      cg: line.cg === undefined ? s.view.cg : line.cg,
    },
    history: pushHistory(s.history, { chapterId: s.chapterId, speaker: line.speaker, text: line.text, thought: line.thought }),
  };
}

/** Move to the next visible line, or to the scene's exit when the lines run out. */
export function advance(story: Story, s: SaveState): SaveState {
  if (s.phase !== 'line') return s;
  const scene = currentScene(story, s);
  for (let i = s.lineIndex + 1; i < scene.lines.length; i++) {
    if (lineVisible(scene.lines[i], s.flags)) return showLine(story, s, i);
  }
  const exit = scene.exit;
  switch (exit.type) {
    case 'goto':
      return enterScene(story, s, exit.scene);
    case 'choice':
      return { ...s, phase: 'choice' };
    case 'chapterEnd':
      return {
        ...s,
        phase: 'end',
        view: { ...s.view, cg: null },
        completedChapters: s.completedChapters.includes(s.chapterId) ? s.completedChapters : [...s.completedChapters, s.chapterId],
      };
  }
}

export function enterScene(story: Story, s: SaveState, sceneId: string): SaveState {
  const scene = getScene(story, s.chapterId, sceneId);
  const entered: SaveState = { ...s, sceneId, lineIndex: -1, phase: 'line', view: { ...s.view, background: scene.background } };
  return advance(story, entered);
}

/** Start (or restart) a chapter. Restarting restores the stats from when it was first entered. */
export function startChapter(story: Story, s: SaveState, chapterId: string): SaveState {
  const ch = getChapter(story, chapterId);
  const snap = s.chapterSnapshots[chapterId];
  const base = snap
    ? { stats: { ...snap.stats, coins: s.stats.coins }, flags: snap.flags }
    : { stats: s.stats, flags: s.flags };
  const first = ch.scenes[ch.startScene];
  const next: SaveState = {
    ...s,
    ...base,
    chapterId,
    sceneId: ch.startScene,
    lineIndex: -1,
    phase: 'line',
    view: { background: first.background, stage: [], cg: null },
    chapterSnapshots: snap ? s.chapterSnapshots : { ...s.chapterSnapshots, [chapterId]: { stats: s.stats, flags: s.flags } },
  };
  return enterScene(story, next, ch.startScene);
}

export function newGame(story: Story): SaveState {
  const first = story.chapters[0];
  const blank: SaveState = {
    version: 1,
    chapterId: first.id,
    sceneId: first.startScene,
    lineIndex: -1,
    stats: structuredClone(story.startingStats),
    flags: [],
    unlockedChapters: story.chapters.filter((c) => c.access.type === 'free').map((c) => c.id),
    completedChapters: [],
    purchasedChoices: [],
    history: [],
    phase: 'line',
    view: { background: first.scenes[first.startScene].background, stage: [], cg: null },
    chapterSnapshots: {},
    updatedAt: Date.now(),
  };
  return startChapter(story, blank, first.id);
}

export function meetsRequirement(s: SaveState, req: Requirement | undefined): boolean {
  if (!req) return true;
  switch (req.kind) {
    case 'stat': return s.stats[req.stat] >= req.min;
    case 'affection': return s.stats.affection[req.target] >= req.min;
    case 'flag': return s.flags.includes(req.flag);
  }
}

export type ChoiceAvailability =
  | { ok: true; free: boolean }
  | { ok: false; reason: 'requirement' | 'coins' };

/** Whether a choice can be picked right now. Premium choices already bought are free. */
export function choiceAvailability(s: SaveState, choice: Choice): ChoiceAvailability {
  if (!meetsRequirement(s, choice.requires)) return { ok: false, reason: 'requirement' };
  if (choice.premium && !s.purchasedChoices.includes(choice.id)) {
    return s.stats.coins >= choice.premium.cost ? { ok: true, free: false } : { ok: false, reason: 'coins' };
  }
  return { ok: true, free: true };
}

/**
 * Apply a picked choice. Coins for premium choices must already have been taken
 * by the monetization service (it records the purchase in `purchasedChoices`).
 */
export function pickChoice(story: Story, s: SaveState, choice: Choice): SaveState {
  if (s.phase !== 'choice') return s;
  const { stats, flags } = applyEffects(s.stats, s.flags, choice.effects);
  const withChoice: SaveState = {
    ...s,
    stats,
    flags,
    history: pushHistory(s.history, { chapterId: s.chapterId, speaker: 'haeun', text: choice.text, choice: true }),
  };
  return enterScene(story, withChoice, choice.next);
}

export function isChapterUnlocked(s: SaveState, chapter: Chapter): boolean {
  return chapter.access.type === 'free' || s.unlockedChapters.includes(chapter.id);
}

export function nextChapterOf(story: Story, s: SaveState): Chapter | null {
  const exit = currentScene(story, s).exit;
  if (exit.type !== 'chapterEnd' || !exit.nextChapter) return null;
  return getChapter(story, exit.nextChapter);
}
