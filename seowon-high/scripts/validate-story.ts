// npm run validate — checks every chapter for broken links before you ship.
import { CHARACTERS } from '../src/content/characters.ts';
import { STORY } from '../src/content/story.ts';
import { validateStory } from '../src/lib/validate.ts';

const errors = validateStory(STORY, CHARACTERS);
const scenes = STORY.chapters.reduce((n, c) => n + Object.keys(c.scenes).length, 0);
if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):\n` + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${STORY.chapters.length} chapters, ${scenes} scenes — no problems found.`);
