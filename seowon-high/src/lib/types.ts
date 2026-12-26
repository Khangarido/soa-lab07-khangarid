// Core data model for the visual novel. Story content (src/content) is written
// against these types; the UI only ever reads them, so a story can be swapped or
// translated without touching components.

export type CharacterId = 'haeun' | 'taejun' | 'sungwoo' | 'minji' | 'teacher';
export type AffectionTarget = 'taejun' | 'sungwoo';
export type Mood = 'neutral' | 'smile' | 'smirk' | 'angry' | 'sad' | 'surprised' | 'blush' | 'cold';
export type SpritePosition = 'left' | 'center' | 'right';
export type BackgroundId =
  | 'school_gate'
  | 'classroom'
  | 'hallway'
  | 'rooftop'
  | 'cafeteria'
  | 'old_house'
  | 'gym'
  | 'night_street';

export type StatKey = 'reputation' | 'charisma' | 'coins';

export interface Stats {
  reputation: number;
  charisma: number;
  coins: number;
  affection: Record<AffectionTarget, number>;
}

/** Stat changes applied by a choice or a line. All fields optional. */
export interface Effects {
  reputation?: number;
  charisma?: number;
  coins?: number;
  affection?: Partial<Record<AffectionTarget, number>>;
  /** Story flags to set (true) for later branching. */
  setFlags?: string[];
}

export interface SpriteOnStage {
  char: CharacterId;
  mood: Mood;
  pos: SpritePosition;
}

export interface Line {
  /** Omit for narration. `'haeun'` is the player character. */
  speaker?: CharacterId;
  text: string;
  /** Replaces who is on stage from this line on. Omit to keep the previous stage. */
  stage?: SpriteOnStage[];
  /** Change the background from this line on. */
  background?: BackgroundId;
  /** Show a full-screen illustration (CG) for this line; `null` hides it. */
  cg?: string | null;
  /** Inner monologue styling (italic, no name plate). */
  thought?: boolean;
  /** Small effect applied when the line is shown (e.g. a reward). */
  effects?: Effects;
  /** Only show this line if the flag is set (or unset, with `!flag`). */
  ifFlag?: string;
}

export type Requirement =
  | { kind: 'stat'; stat: Exclude<StatKey, 'coins'>; min: number }
  | { kind: 'affection'; target: AffectionTarget; min: number }
  | { kind: 'flag'; flag: string };

export interface Choice {
  id: string;
  text: string;
  next: string;
  effects?: Effects;
  /** Stat-gated choice: shown but disabled until met. */
  requires?: Requirement;
  /** Premium choice: costs coins once (re-reads are free). */
  premium?: { cost: number };
}

export type SceneExit =
  | { type: 'goto'; scene: string }
  | { type: 'choice'; prompt?: string; choices: Choice[] }
  | { type: 'chapterEnd'; nextChapter?: string };

export interface Scene {
  id: string;
  background: BackgroundId;
  lines: Line[];
  exit: SceneExit;
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  /** One-line hook shown on the chapter list and unlock modal. */
  teaser: string;
  /** Free chapters are open by default; paid ones need unlocking. */
  access: { type: 'free' } | { type: 'paid'; cost: number };
  startScene: string;
  scenes: Record<string, Scene>;
}

export interface Story {
  id: string;
  title: string;
  subtitle: string;
  startingStats: Stats;
  chapters: Chapter[];
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  /** Accent colour used by the name plate and the placeholder sprite. */
  color: string;
  /** Moods that have art. Others fall back to `neutral`. */
  moods: Mood[];
}

export interface HistoryEntry {
  chapterId: string;
  speaker?: CharacterId;
  text: string;
  thought?: boolean;
  /** Set for a picked choice. */
  choice?: boolean;
}

export interface SaveState {
  version: 1;
  chapterId: string;
  sceneId: string;
  lineIndex: number;
  stats: Stats;
  flags: string[];
  unlockedChapters: string[];
  completedChapters: string[];
  purchasedChoices: string[];
  history: HistoryEntry[];
  /** What the reader is showing: a line, the choices of the scene, or the chapter-end card. */
  phase: 'line' | 'choice' | 'end';
  /** Current visuals. Stored (not derived) so they carry across scenes. */
  view: ViewState;
  /** Stats + flags when each chapter was first entered, so re-reading can't farm stats. */
  chapterSnapshots: Record<string, { stats: Stats; flags: string[] }>;
  updatedAt: number;
}

export interface ViewState {
  background: BackgroundId;
  stage: SpriteOnStage[];
  cg: string | null;
}
