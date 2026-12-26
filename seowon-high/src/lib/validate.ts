// Static checks for story content: broken scene links, unknown characters,
// duplicate choice ids. Run with `npm run validate` after editing chapters.
import type { CharacterId, Story } from './types';

export function validateStory(story: Story, characters: Record<string, unknown>): string[] {
  const errors: string[] = [];
  const chapterIds = new Set(story.chapters.map((c) => c.id));
  const choiceIds = new Set<string>();
  const knownChar = (c: CharacterId | undefined) => !c || c in characters;

  for (const ch of story.chapters) {
    const at = (scene: string) => `${ch.id}/${scene}`;
    if (!ch.scenes[ch.startScene]) errors.push(`${ch.id}: start scene "${ch.startScene}" missing`);
    const reachable = new Set<string>();
    const queue = [ch.startScene];
    while (queue.length) {
      const id = queue.pop()!;
      if (reachable.has(id) || !ch.scenes[id]) continue;
      reachable.add(id);
      const exit = ch.scenes[id].exit;
      if (exit.type === 'goto') queue.push(exit.scene);
      if (exit.type === 'choice') queue.push(...exit.choices.map((c) => c.next));
    }
    for (const [key, sc] of Object.entries(ch.scenes)) {
      if (sc.id !== key) errors.push(`${at(key)}: id "${sc.id}" does not match its key`);
      if (!reachable.has(key)) errors.push(`${at(key)}: unreachable`);
      sc.lines.forEach((l, i) => {
        if (!knownChar(l.speaker)) errors.push(`${at(key)}[${i}]: unknown speaker "${l.speaker}"`);
        l.stage?.forEach((sp) => !knownChar(sp.char) && errors.push(`${at(key)}[${i}]: unknown sprite "${sp.char}"`));
        if (!l.text.trim()) errors.push(`${at(key)}[${i}]: empty text`);
      });
      const exit = sc.exit;
      if (exit.type === 'goto' && !ch.scenes[exit.scene]) errors.push(`${at(key)}: goto missing scene "${exit.scene}"`);
      if (exit.type === 'chapterEnd' && exit.nextChapter && !chapterIds.has(exit.nextChapter)) {
        errors.push(`${at(key)}: next chapter "${exit.nextChapter}" missing`);
      }
      if (exit.type === 'choice') {
        if (!exit.choices.length) errors.push(`${at(key)}: choice with no options`);
        for (const c of exit.choices) {
          if (choiceIds.has(c.id)) errors.push(`${at(key)}: duplicate choice id "${c.id}"`);
          choiceIds.add(c.id);
          if (!ch.scenes[c.next]) errors.push(`${at(key)}: choice "${c.id}" goes to missing scene "${c.next}"`);
          if (c.premium && c.premium.cost <= 0) errors.push(`${at(key)}: choice "${c.id}" has a non-positive price`);
        }
        if (exit.choices.every((c) => c.requires || c.premium)) {
          errors.push(`${at(key)}: every choice is gated — a player could get stuck`);
        }
      }
    }
  }
  return errors;
}
