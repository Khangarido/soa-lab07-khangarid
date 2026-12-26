'use client';

import { backgroundSrc, cgSrc, spriteMood, spriteSrc } from '@/lib/assets';
import type { CharacterId, ViewState } from '@/lib/types';
import { BackgroundPlaceholder, CgPlaceholder, SpritePlaceholder } from './placeholders';
import SmartImage from './SmartImage';

const POS: Record<string, string> = { left: '27%', center: '50%', right: '73%' };

/** Background, character sprites and CG for the current line. */
export default function Stage({ view, speaker }: { view: ViewState; speaker?: CharacterId }) {
  const many = view.stage.length > 1;
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* keyed so a new background cross-fades in */}
      <div key={view.background} className="absolute inset-0 animate-fade-in">
        <SmartImage
          src={backgroundSrc(view.background)}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          fallback={<BackgroundPlaceholder id={view.background} />}
        />
      </div>

      <div className="absolute inset-x-0 bottom-[6%] top-[16%]">
        {view.stage.map((sp) => {
          const mood = spriteMood(sp.char, sp.mood);
          const dim = speaker && speaker !== sp.char && speaker !== 'haeun';
          return (
            // Outer div positions (translateX); inner div animates, so the two transforms don't clash.
            <div
              key={sp.char}
              className="absolute bottom-0 h-full transition-[left,filter] duration-500"
              style={{
                left: POS[sp.pos],
                width: many ? '60%' : '74%',
                transform: 'translateX(-50%)',
                filter: dim ? 'brightness(0.6) saturate(0.8)' : 'none',
              }}
            >
              <div className="h-full w-full animate-sprite-in">
                <SmartImage
                  src={spriteSrc(sp.char, mood)}
                  alt={`${sp.char} ${mood}`}
                  className="h-full w-full object-contain object-bottom"
                  fallback={<SpritePlaceholder char={sp.char} mood={mood} />}
                />
              </div>
            </div>
          );
        })}
      </div>

      {view.cg && (
        <div key={view.cg} className="absolute inset-0 z-10 animate-fade-in">
          <SmartImage src={cgSrc(view.cg)} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<CgPlaceholder id={view.cg} />} />
        </div>
      )}
      {/* soft vignette so the dialogue box always reads */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
    </div>
  );
}
