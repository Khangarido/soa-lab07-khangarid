# Art prompt pack — Fallen Queen of Seowon High

Use these in the Gemini app (Nano Banana image model) or any image generator.
Save each image with the **file name** shown, then send them over (or drop them into
`public/assets/...`). The game picks them up automatically; anything missing keeps its placeholder.

## How to keep characters consistent

1. Generate the **neutral** image of a character first.
2. In the **same chat**, ask for each other mood: *"Same character, same outfit, same pose and
   framing, plain white background. Change only the expression to: …"*
3. Keep the white background: it is removed automatically so the character stands on the scene.

**Style line to add to every prompt:**
> Korean webtoon (manhwa) romance style, clean crisp line art, soft cel shading, polished, vertical
> knees-up character sprite facing the viewer, plain solid white background, single character, no text.

All characters are high-school students (except the teacher): school-appropriate, fully clothed uniforms.

## Characters → `public/assets/characters/`

### Taejun — cold, elegant heir (accent: blue)
Base: *17-year-old boy, sharp handsome face, black slightly messy swept hair, dark grey eyes, tall,
neat navy blazer uniform, white shirt, blue tie, one hand in pocket.*

| File | Expression |
| --- | --- |
| `taejun_neutral.png` | calm, unreadable |
| `taejun_cold.png` | half-lidded, distant, unimpressed |
| `taejun_smirk.png` | one corner of the mouth raised, amused |
| `taejun_surprised.png` | eyes slightly wide, caught off guard |
| `taejun_blush.png` | looking aside, faint blush, embarrassed |
| `taejun_angry.png` | brows drawn, jaw tight |

### Sungwoo — warm student council president, childhood friend (accent: gold)
Base: *17-year-old boy, gentle kind face, soft light-brown hair, warm brown eyes, navy blazer
uniform, gold tie, red student-council armband on the left sleeve.*

| File | Expression |
| --- | --- |
| `sungwoo_neutral.png` | friendly, relaxed |
| `sungwoo_smile.png` | bright open smile |
| `sungwoo_sad.png` | worried, soft frown |
| `sungwoo_surprised.png` | eyebrows up, mouth slightly open |
| `sungwoo_blush.png` | shy smile, scratching his cheek, blush |

### Minji — the new queen bee, rival (accent: purple)
Base: *17-year-old girl, pretty, long wavy dark-wine hair with a purple ribbon, confident posture,
arms crossed, navy blazer uniform, pleated knee-length skirt, purple bow.*

| File | Expression |
| --- | --- |
| `minji_neutral.png` | composed, slightly haughty |
| `minji_smirk.png` | mocking smile |
| `minji_angry.png` | glaring |
| `minji_surprised.png` | shocked, offended |

### Ms. Kang — homeroom teacher (accent: grey)
Base: *woman in her 30s, hair in a neat low bun, glasses, grey blazer and skirt, holding a class register.*

| File | Expression |
| --- | --- |
| `teacher_neutral.png` | professional |
| `teacher_angry.png` | stern |

### Ha-eun — the fallen queen (optional, for the title screen / CG)
*17-year-old girl, elegant, long straight dark-brown hair, determined eyes, navy blazer uniform with
pink ribbon, slightly worn but neat.* → `haeun_neutral.png`, `haeun_smile.png`, `haeun_sad.png`, …

## Backgrounds → `public/assets/backgrounds/` (vertical 9:16, no people, no text)

Style line: *Korean webtoon background art, detailed, soft lighting, vertical 9:16, no people, no text.*

| File | Scene |
| --- | --- |
| `school_gate.png` | elite Korean high school main gate, iron gates, cherry blossom trees, morning |
| `classroom.png` | bright classroom, rows of desks, large windows, afternoon sun |
| `hallway.png` | long school hallway with lockers and windows, daytime |
| `rooftop.png` | school rooftop with railing, city skyline at sunset |
| `cafeteria.png` | modern school cafeteria, long tables, windows |
| `old_house.png` | small old Seoul house exterior, warm lit window, evening |
| `gym.png` | school gymnasium with stage and banners |
| `night_street.png` | quiet Seoul residential street at night, street lamps |

## CG → `public/assets/cg/`

| File | Scene |
| --- | --- |
| `rooftop_photo.png` | at sunset on the school rooftop, a boy in a navy blazer carefully holds an old family photo by its edges while a girl beside him watches, emotional, wind in their hair, vertical 9:16 webtoon panel |
