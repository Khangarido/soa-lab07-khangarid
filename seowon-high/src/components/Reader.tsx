'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { STORY } from '@/content/story';
import { UI } from '@/content/ui';
import { currentLine, currentScene, getChapter } from '@/lib/engine';
import type { Choice, SaveState } from '@/lib/types';
import ChoiceList from './ChoiceList';
import DialogueBox from './DialogueBox';
import Hud from './Hud';
import Stage from './Stage';

const CHARS_PER_SECOND = 45;

interface Props {
  save: SaveState;
  /** True while a sheet/modal is open: taps and keys must not advance the story. */
  paused: boolean;
  onAdvance: () => void;
  onPick: (choice: Choice) => void;
  onMenu: () => void;
  onHistory: () => void;
  onCoins: () => void;
  onStats: () => void;
}

/** Typewriter reveal for one line; returns [shown chars, finish()]. */
function useTypewriter(text: string, key: string): [number, boolean, () => void] {
  const [state, setState] = useState({ key, shown: 0 });
  let shown = state.shown;
  if (state.key !== key) {
    shown = 0;
    setState({ key, shown: 0 });
  }
  const done = shown >= text.length;

  useEffect(() => {
    if (done) return;
    const start = performance.now() - (shown / CHARS_PER_SECOND) * 1000;
    let raf = 0;
    const tick = (t: number) => {
      const n = Math.min(text.length, Math.floor(((t - start) / 1000) * CHARS_PER_SECOND));
      setState((s) => (s.key === key ? { key, shown: n } : s));
      if (n < text.length) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // `shown` is only read to resume; restarting on each char would be wasteful.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, text, done]);

  const finish = useCallback(() => setState({ key, shown: text.length }), [key, text.length]);
  return [shown, done, finish];
}

export default function Reader({ save, paused, onAdvance, onPick, onMenu, onHistory, onCoins, onStats }: Props) {
  const scene = currentScene(STORY, save);
  const line = currentLine(STORY, save);
  const chapter = getChapter(STORY, save.chapterId);
  const lineKey = `${save.chapterId}/${save.sceneId}/${save.lineIndex}/${save.history.length}`;
  const [shown, done, finish] = useTypewriter(line?.text ?? '', lineKey);

  const tap = useCallback(() => {
    if (paused || save.phase !== 'line') return;
    if (!done) finish();
    else onAdvance();
  }, [paused, save.phase, done, finish, onAdvance]);

  // Space / Enter / → advance on desktop.
  const tapRef = useRef(tap);
  tapRef.current = tap;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        if ((e.target as HTMLElement)?.tagName === 'BUTTON') return;
        e.preventDefault();
        tapRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const exit = scene.exit;
  return (
    <div className="absolute inset-0 select-none" onClick={tap}>
      <Stage view={save.view} speaker={line?.speaker} />
      <Hud
        chapterLabel={`${UI.chapter} ${chapter.number} · ${chapter.title}`}
        stats={save.stats}
        onMenu={onMenu}
        onHistory={onHistory}
        onCoins={onCoins}
        onStats={onStats}
      />
      <div className="absolute inset-x-0 bottom-0 z-20 pb-[env(safe-area-inset-bottom)]">
        {save.phase === 'choice' && exit.type === 'choice' && (
          <ChoiceList key={lineKey} prompt={exit.prompt} choices={exit.choices} save={save} onPick={onPick} />
        )}
        {line && save.phase !== 'end' && (
          <DialogueBox line={line} shown={save.phase === 'choice' ? line.text.length : shown} done={done && save.phase === 'line'} />
        )}
      </div>
    </div>
  );
}
