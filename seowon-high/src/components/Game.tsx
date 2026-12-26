'use client';

// Top-level controller: owns the save, routes between screens and sheets, and is
// the only place that talks to the engine, storage and monetization services.
import { useCallback, useEffect, useRef, useState } from 'react';
import { STORY } from '@/content/story';
import { UI } from '@/content/ui';
import { advance, getChapter, isChapterUnlocked, newGame, nextChapterOf, pickChoice, startChapter } from '@/lib/engine';
import { statDiff } from '@/lib/format';
import { clearSave, loadSave, writeSave } from '@/lib/storage';
import type { Chapter, Choice, SaveState } from '@/lib/types';
import { purchaseCoins, spendCoinsForChoice, unlockChapter } from '@/services/monetization';
import BacklogDrawer from './BacklogDrawer';
import ChapterEndCard from './ChapterEndCard';
import ChapterSelect from './ChapterSelect';
import { EffectChips } from './ChoiceList';
import CoinShop from './CoinShop';
import Reader from './Reader';
import Sheet from './Sheet';
import StatsPanel from './StatsPanel';
import TitleScreen from './TitleScreen';
import Toasts, { type Toast } from './Toasts';
import UnlockModal from './UnlockModal';

type Screen = 'title' | 'chapters' | 'reader';
type Overlay =
  | { kind: 'menu' }
  | { kind: 'history' }
  | { kind: 'stats' }
  | { kind: 'shop' }
  | { kind: 'unlock'; chapterId: string }
  | { kind: 'premium'; choice: Choice }
  | { kind: 'newGame' }
  | null;

let toastId = 0;

export default function Game() {
  const [ready, setReady] = useState(false);
  const [save, setSave] = useState<SaveState | null>(null);
  const [hasSave, setHasSave] = useState(false);
  const [screen, setScreen] = useState<Screen>('title');
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const saveRef = useRef<SaveState | null>(null);

  // Load after mount so server and client render the same first frame.
  useEffect(() => {
    const loaded = loadSave(STORY);
    setSave(loaded);
    saveRef.current = loaded;
    setHasSave(!!loaded);
    setReady(true);
  }, []);

  /** Every state change goes through here: stat toasts + auto-save. */
  const commit = useCallback((next: SaveState) => {
    const prev = saveRef.current;
    if (prev) {
      const chips = statDiff(prev.stats, next.stats);
      if (chips.length) {
        const fresh = chips.map((c) => ({ ...c, id: ++toastId }));
        setToasts((t) => [...t, ...fresh]);
        setTimeout(() => setToasts((t) => t.filter((x) => !fresh.some((f) => f.id === x.id))), 1900);
      }
    }
    saveRef.current = next;
    setSave(next);
    setHasSave(true);
    writeSave(next);
  }, []);

  const current = () => saveRef.current ?? newGame(STORY);

  const openChapter = useCallback(
    (chapter: Chapter) => {
      const s = saveRef.current ?? newGame(STORY);
      if (!saveRef.current) commit(s);
      if (!isChapterUnlocked(s, chapter)) {
        setOverlay({ kind: 'unlock', chapterId: chapter.id });
        return;
      }
      // Resume the chapter in progress; otherwise (re)start it from the top.
      const resume = s.chapterId === chapter.id && s.phase !== 'end';
      if (!resume) commit(startChapter(STORY, saveRef.current!, chapter.id));
      setOverlay(null);
      setScreen('reader');
    },
    [commit],
  );

  const onContinue = () => {
    if (!saveRef.current) commit(newGame(STORY));
    setScreen('reader');
  };

  const onPick = async (choice: Choice) => {
    const s = current();
    if (choice.premium && !s.purchasedChoices.includes(choice.id)) {
      setOverlay({ kind: 'premium', choice });
      return;
    }
    commit(pickChoice(STORY, s, choice));
  };

  const confirmPremium = async (choice: Choice) => {
    setBusy(choice.id);
    const res = await spendCoinsForChoice(current(), choice);
    setBusy(null);
    if (!res.ok) {
      setOverlay(res.error.code === 'insufficient_coins' ? { kind: 'shop' } : null);
      return;
    }
    setOverlay(null);
    commit(pickChoice(STORY, res.value, choice));
  };

  const doUnlock = async (chapterId: string) => {
    setBusy(chapterId);
    const res = await unlockChapter(STORY, current(), chapterId);
    setBusy(null);
    if (!res.ok) {
      setOverlay({ kind: 'shop' });
      return;
    }
    commit(res.value);
    openChapter(getChapter(STORY, chapterId));
  };

  const buyCoins = async (packId: string) => {
    setBusy(packId);
    const res = await purchaseCoins(current(), packId);
    setBusy(null);
    if (res.ok) {
      commit(res.value);
      setOverlay(null);
    }
  };

  if (!ready) return <Frame />;

  const s = save;
  const chapter = s ? getChapter(STORY, s.chapterId) : null;
  const next = s && s.phase === 'end' ? nextChapterOf(STORY, s) : null;

  return (
    <Frame>
      {screen === 'title' && (
        <TitleScreen hasSave={hasSave} onContinue={onContinue} onNewGame={() => setOverlay({ kind: 'newGame' })} onChapters={() => {
          if (!saveRef.current) commit(newGame(STORY));
          setScreen('chapters');
        }} />
      )}

      {screen === 'chapters' && s && (
        <ChapterSelect save={s} onOpen={openChapter} onBack={() => setScreen('title')} onCoins={() => setOverlay({ kind: 'shop' })} />
      )}

      {screen === 'reader' && s && chapter && (
        <>
          <Reader
            save={s}
            paused={overlay !== null}
            onAdvance={() => commit(advance(STORY, current()))}
            onPick={onPick}
            onMenu={() => setOverlay({ kind: 'menu' })}
            onHistory={() => setOverlay({ kind: 'history' })}
            onCoins={() => setOverlay({ kind: 'shop' })}
            onStats={() => setOverlay({ kind: 'stats' })}
          />
          {s.phase === 'end' && (
            <ChapterEndCard
              chapter={chapter}
              next={next}
              nextUnlocked={!!next && isChapterUnlocked(s, next)}
              stats={s.stats}
              onNext={() => next && openChapter(next)}
              onChapters={() => setScreen('chapters')}
            />
          )}
        </>
      )}

      <Toasts toasts={toasts} />

      {overlay?.kind === 'menu' && (
        <Sheet title={UI.menu} onClose={() => setOverlay(null)}>
          <div className="grid gap-2 pb-3">
            {[
              [UI.continue, () => setOverlay(null)],
              [UI.chapters, () => { setOverlay(null); setScreen('chapters'); }],
              [UI.stats, () => setOverlay({ kind: 'stats' })],
              [UI.history, () => setOverlay({ kind: 'history' })],
              [UI.coinShop, () => setOverlay({ kind: 'shop' })],
              [UI.toTitle, () => { setOverlay(null); setScreen('title'); }],
            ].map(([label, fn]) => (
              <button key={label as string} type="button" onClick={fn as () => void} className="h-12 rounded-2xl bg-white/[0.07] text-left px-4 text-[16px] font-semibold active:scale-[0.98]">
                {label as string}
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {overlay?.kind === 'history' && s && <BacklogDrawer history={s.history} onClose={() => setOverlay(null)} />}
      {overlay?.kind === 'stats' && s && <StatsPanel stats={s.stats} onClose={() => setOverlay(null)} />}
      {overlay?.kind === 'shop' && s && (
        <CoinShop coins={s.stats.coins} busyPack={busy} onBuy={buyCoins} onClose={() => setOverlay(null)} />
      )}
      {overlay?.kind === 'unlock' && s && (
        <UnlockModal
          chapter={getChapter(STORY, overlay.chapterId)}
          coins={s.stats.coins}
          busy={busy === overlay.chapterId}
          onUnlock={() => doUnlock(overlay.chapterId)}
          onGetCoins={() => setOverlay({ kind: 'shop' })}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay?.kind === 'premium' && s && (
        <Sheet title={UI.premium} onClose={() => setOverlay(null)}>
          <div className="pb-3">
            <p className="text-[16px] font-medium leading-snug">{overlay.choice.text}</p>
            <EffectChips choice={overlay.choice} />
            <p className="mt-4 text-[15px]">{UI.confirmPremium(overlay.choice.premium!.cost)}</p>
            <p className="mt-1 text-[14px] text-amber-200">🪙 {UI.coins}: {s.stats.coins}</p>
            {s.stats.coins >= overlay.choice.premium!.cost ? (
              <button type="button" disabled={!!busy} onClick={() => confirmPremium(overlay.choice)} className="mt-4 h-12 w-full rounded-2xl bg-gradient-to-r from-amber-300 to-amber-500 font-bold text-[#2a1840] active:scale-[0.98] disabled:opacity-60">
                🪙 {UI.spend(overlay.choice.premium!.cost)}
              </button>
            ) : (
              <>
                <p className="mt-1 text-[14px] text-rose-200">{UI.notEnoughCoins(overlay.choice.premium!.cost - s.stats.coins)}</p>
                <button type="button" onClick={() => setOverlay({ kind: 'shop' })} className="mt-4 h-12 w-full rounded-2xl bg-gradient-to-r from-amber-300 to-amber-500 font-bold text-[#2a1840]">
                  {UI.getCoins}
                </button>
              </>
            )}
            <button type="button" onClick={() => setOverlay(null)} className="mt-2 h-11 w-full rounded-2xl text-white/70">{UI.cancel}</button>
          </div>
        </Sheet>
      )}
      {overlay?.kind === 'newGame' && (
        <Sheet title={UI.newGame} onClose={() => setOverlay(null)}>
          <p className="text-[15px] text-white/80">{UI.newGameConfirm}</p>
          <div className="mt-4 flex gap-2 pb-3">
            <button type="button" onClick={() => setOverlay(null)} className="h-12 flex-1 rounded-2xl border border-white/20 font-semibold">{UI.cancel}</button>
            <button
              type="button"
              onClick={() => {
                clearSave();
                saveRef.current = null;
                commit(newGame(STORY));
                setOverlay(null);
                setScreen('reader');
              }}
              className="h-12 flex-1 rounded-2xl bg-rose-500 font-bold"
            >
              {UI.newGame}
            </button>
          </div>
        </Sheet>
      )}
    </Frame>
  );
}

/** Full-screen on phones; a centred 9:16 frame on larger screens. */
function Frame({ children }: { children?: React.ReactNode }) {
  return (
    <main className="flex h-dvh w-full items-center justify-center bg-[radial-gradient(80%_60%_at_50%_40%,#2a1840_0%,#07040f_100%)]">
      <div className="relative h-dvh w-full overflow-hidden bg-[#0f0a1e] sm:h-[min(100dvh-2rem,920px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[2rem] sm:border sm:border-white/10 sm:shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
        {children}
      </div>
    </main>
  );
}
