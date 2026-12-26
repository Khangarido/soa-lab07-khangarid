# Fallen Queen of Seowon High

A mobile-first, manhwa-style visual novel built with Next.js (App Router), TypeScript and Tailwind CSS.
Tap-to-advance dialogue, branching choices, stats, affection, premium choices and locked chapters.

```bash
npm install
npm run dev        # http://localhost:3000
npm run validate   # check the story for broken links before shipping
npm run build      # production build
```

It runs immediately with no art: every missing image draws an SVG/CSS placeholder.

## Project layout

```
src/
  content/            ← everything you edit to change or translate the story
    story.ts          story title, starting stats, chapter list
    chapters/         chapter1.ts … one file per chapter (scenes, lines, choices)
    characters.ts     names, colours, which moods have art
    assets.ts         asset path conventions, overrides, placeholder colours
    ui.ts             every UI string (copy it to translate)
  lib/
    types.ts          the data model (Chapter, Scene, Line, Choice, SaveState…)
    engine.ts         pure story engine: advance, pickChoice, startChapter…
    storage.ts        localStorage auto-save with validation
    assets.ts         resolves sprite/background/CG paths
    validate.ts       static checks used by `npm run validate`
  services/
    monetization.ts   canUnlockChapter, unlockChapter, spendCoinsForChoice, purchaseCoins
  components/         UI only: Reader, Stage, DialogueBox, ChoiceList, sheets, screens
```

The UI never contains story text or rules: components read `content/` and call `lib/engine.ts`.

## Writing chapters

A chapter is a map of scenes. Each scene has a background, lines, and an exit:

```ts
rooftop: {
  id: 'rooftop',
  background: 'rooftop',
  lines: [
    { text: 'The door creaks.' },                                      // narration
    { speaker: 'taejun', text: 'So this is where the queen hides.',
      stage: [{ char: 'taejun', mood: 'neutral', pos: 'center' }] },   // who is on screen
    { speaker: 'haeun', text: 'Breathe.', thought: true },             // inner monologue
  ],
  exit: {
    type: 'choice',
    prompt: 'The wind picks up.',
    choices: [
      { id: 'ch1_roof_ask', text: 'Ask why he came.', next: 'roof_ask', effects: { affection: { taejun: 5 } } },
      { id: 'ch1_roof_wit', text: 'A witty line.', next: 'roof_wit',
        requires: { kind: 'stat', stat: 'charisma', min: 8 } },          // stat-gated
      { id: 'ch1_roof_photo', text: 'Show him the photo.', next: 'roof_photo',
        premium: { cost: 15 }, effects: { affection: { taejun: 12 }, setFlags: ['saw_photo'] } },
    ],
  },
},
```

- Exits: `goto` (next scene), `choice`, or `chapterEnd` (with optional `nextChapter`).
- `stage` and `background` persist until changed, even across scenes. `cg: 'id'` shows an illustration; `cg: null` hides it.
- `ifFlag: 'saw_photo'` (or `'!saw_photo'`) shows a line only on some branches.
- Choice ids must be unique across the story (purchases are stored by id).
- Effects previews (“★ Reputation +3”, “♥ Taejun +5”) are generated from `effects` automatically.
- Set a chapter's `access` to `{ type: 'free' }` or `{ type: 'paid', cost: 50 }`.

Run `npm run validate` after editing: it reports missing scenes, unreachable scenes, unknown characters,
duplicate choice ids and choice lists where every option is gated.

## Art

Drop files into `public/assets/` and they replace the placeholders automatically:

| What | Path | Example |
| --- | --- | --- |
| Character sprite | `characters/{char}_{mood}.png` | `taejun_smirk.png` |
| Background | `backgrounds/{background}.png` | `rooftop.png` |
| CG illustration | `cg/{id}.png` | `rooftop_photo.png` |

Sprites are drawn bottom-aligned and contained, so tall transparent PNGs (roughly 3:5, bust or
knees-up) work best. Moods a character has no art for fall back to `neutral` (list them in
`characters.ts`). To use another format or a CDN, add entries to `ASSET_OVERRIDES` in `content/assets.ts`.

## Translating (e.g. Mongolian)

1. Copy `content/ui.ts` → translate the values, and set `export const UI = UI_MN`.
2. Translate `text`, `prompt`, chapter `title`/`teaser` in `content/chapters/*` and names in `characters.ts`.

No component changes are needed.

## Saves

Progress auto-saves to `localStorage` (`seowon.save.v1`) after every tap. Saves are validated on load:
if a chapter or scene was removed, the player starts fresh instead of crashing. Re-reading a chapter
restores the stats it started with (so stats can't be farmed), keeps coins, and doesn't pay coin
rewards twice. Premium choices are bought once and free on re-reads.

## Monetization

`src/services/monetization.ts` runs locally today (coins live in the save; the coin shop is a test
mode that credits coins without charging). Every function is `async` and returns a `Result`, the same
shape a server call will have, so the UI won't change when you wire it up:

- **Supabase**: store `coins`, `unlocked_chapters`, `purchased_choices` in a wallet table with
  row-level security, and do each spend in a Postgres function (`unlock_chapter`, `buy_choice`) that
  checks the balance atomically. The browser never writes its own balance.
- **QPay / byl.mn**: `purchaseCoins` should call your own API route to create the invoice (keys stay on
  the server), show the QR/bank links, and let the provider's callback credit coins server-side.

Prices: chapter 3 costs 50 coins, the premium choice 15; players start with 30 and earn 5 for
finishing chapter 1. Coin packs and MNT prices are in `COIN_PACKS`.
