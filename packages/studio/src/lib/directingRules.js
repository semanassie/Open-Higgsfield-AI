/**
 * Anti-slop directing rules for Production Studio.
 * Sourced from https://sirlifehacker.github.io/rules-ai-video-breaks/
 * (AI slop is a directing problem — 24 rules).
 */

/** @typedef {{
 *   id: number,
 *   section: string,
 *   title: string,
 *   one: string,
 *   prompt: string,
 *   when: string,
 *   mistake: string,
 * }} DirectingRule */

/** @type {DirectingRule[]} */
export const DIRECTING_RULES = [
  {
    "id": 1,
    "section": "Camera",
    "title": "Put an operator behind it",
    "one": "A perfectly smooth move reads as a machine. A person holding the camera sways, lags and catches up.",
    "prompt": "Handheld, operated by a person. The frame sways slightly and catches up to her a beat late when she moves. No gimbal, no rail.",
    "when": "Any shot that follows a person.",
    "mistake": "Models glide the camera on a perfect rail at constant speed."
  },
  {
    "id": 2,
    "section": "Camera",
    "title": "Don't cross the line",
    "one": "Draw a line between two people. Keep every angle on one side of it, or they stop looking at each other.",
    "prompt": "Two-person scene. Every angle stays on the same side of the line between them. He always looks screen-right, she always looks screen-left.",
    "when": "Dialogue, fights, anything with two sides.",
    "mistake": "Each generation picks its own side, so eyelines flip between shots."
  },
  {
    "id": 3,
    "section": "Camera",
    "title": "Dirty the frame",
    "one": "Shoot past something. A shoulder, a glass or a doorframe in the foreground puts the camera in the room.",
    "prompt": "Shot past an out-of-focus shoulder and a bar glass in the left foreground. The foreground shifts against her as the camera drifts.",
    "when": "Close-ups and conversation coverage.",
    "mistake": "Clean, empty frames with nothing between lens and subject."
  },
  {
    "id": 4,
    "section": "Camera",
    "title": "Give the move a reason",
    "one": "The camera moves because something in the scene moved. If nothing happened, hold still.",
    "prompt": "The camera holds still until she stands, then moves with her. It stops when she stops.",
    "when": "Every push-in, pan and track.",
    "mistake": "Drifting push-ins and orbits on a subject who is doing nothing."
  },
  {
    "id": 5,
    "section": "Frame",
    "title": "Pull focus to tell it",
    "one": "Focus is a pointer. Rack from one face to the other and the audience follows.",
    "prompt": "Focus on him as he tells the joke, then rack focus to her in the background trying not to laugh.",
    "when": "Two subjects at different depths.",
    "mistake": "Everything sharp, so nothing is chosen."
  },
  {
    "id": 6,
    "section": "Frame",
    "title": "Make them small",
    "one": "Scale is emotion. One person as five percent of a huge frame says more than another mid-shot.",
    "prompt": "Extreme wide. He is a small figure, about 5% of the frame, alone in the empty ballroom under the chandeliers.",
    "when": "Loneliness, awe, the end of a scene.",
    "mistake": "The safe mid-shot, every time."
  },
  {
    "id": 7,
    "section": "Frame",
    "title": "Only one thing moves",
    "one": "Eyes go to motion. If the important thing is the only thing moving, nobody misses it.",
    "prompt": "Everything in frame is still except her hand reaching for the envelope.",
    "when": "Reveals, inserts, the beat that matters.",
    "mistake": "Hair, curtains, extras and camera all moving at once."
  },
  {
    "id": 8,
    "section": "Frame",
    "title": "Land the cut where the eye already is",
    "one": "After a cut, the viewer is still looking at the same spot on the screen. Put the next subject there.",
    "prompt": "Her face sits in the right third of the frame, eyes on the upper line, matching the position of the door handle in the previous shot.",
    "when": "Fast cuts and action.",
    "mistake": "Each shot composed alone, so the eye has to hunt after every cut."
  },
  {
    "id": 9,
    "section": "Light",
    "title": "Name the lamp",
    "one": "Plastic faces come from light with no source. Say which lamp lights the cheek and what blocks it.",
    "prompt": "Key light is the pendant over the kitchen island, camera-left. His shoulder blocks part of it. Fill is bounce from the window.",
    "when": "Every shot with a face.",
    "mistake": "Even, sourceless glow from everywhere."
  },
  {
    "id": 10,
    "section": "Light",
    "title": "Let the light change",
    "one": "A fridge door, a passing car, a phone screen. When the light changes on screen, it proves it has a source.",
    "prompt": "Dark kitchen. She opens the fridge and cool light spills across her face, then falls away as the door closes.",
    "when": "Night interiors and quiet scenes.",
    "mistake": "One fixed light level from first frame to last."
  },
  {
    "id": 11,
    "section": "Light",
    "title": "Leave half of it dark",
    "one": "You do not need to see the whole face. What stays in shadow is what makes it a film.",
    "prompt": "Half of his face falls off into black. Only the eye nearest the window catches light.",
    "when": "Tension, intimacy, anyone thinking.",
    "mistake": "Every face lit evenly, like a product."
  },
  {
    "id": 12,
    "section": "Light",
    "title": "Keep the sun where it was",
    "one": "If the shadow falls left in one shot, it falls left in the next. Light direction is continuity.",
    "prompt": "Late sun from camera-left in every shot of this scene. Shadows fall to the right and long.",
    "when": "Any scene cut from more than one generation.",
    "mistake": "Each clip invents its own sun."
  },
  {
    "id": 13,
    "section": "Performance",
    "title": "Let them blink",
    "one": "People blink 15 to 20 times a minute. An actor who has not blinked in nine seconds looks dead.",
    "prompt": "She blinks once right after the hard line, then holds his gaze without blinking.",
    "when": "Close-ups longer than three seconds.",
    "mistake": "Wide-open eyes for the whole clip."
  },
  {
    "id": 14,
    "section": "Performance",
    "title": "Breathe before the line",
    "one": "Breath is the bridge between the thought and the words. One inhale before the line changes the read.",
    "prompt": "He takes a slow breath in through his nose, shoulders rising, before he answers.",
    "when": "Bad news, decisions, any important line.",
    "mistake": "Lines start cold, with no breath at all."
  },
  {
    "id": 15,
    "section": "Performance",
    "title": "Give them a task",
    "one": "A chore gives the body a purpose, and purpose reads as acting. Idle hands read as a render.",
    "prompt": "While she talks, she takes a napkin from the drawer, closes it with her hip, reaches up and sets a glass on the shelf.",
    "when": "Dialogue scenes and anyone waiting.",
    "mistake": "Hands that float and gesture at nothing."
  },
  {
    "id": 16,
    "section": "Performance",
    "title": "Give each one their own walk",
    "one": "Everyone walks differently. Assign each character a gait and write it into every walking shot.",
    "prompt": "She walks fast and light on the balls of her feet. He takes slow, heavy steps with his weight back.",
    "when": "Any shot with more than one person walking.",
    "mistake": "One generic glide shared by the whole cast."
  },
  {
    "id": 17,
    "section": "Edit",
    "title": "Start one second early",
    "one": "Generated clips start mid-pose. Real footage catches people already doing something.",
    "prompt": "The shot begins a second before anything happens: she is mid-sip, sets the cup down, then looks up.",
    "when": "The first second of every clip.",
    "mistake": "The clip opens on the action, like a model hitting a mark."
  },
  {
    "id": 18,
    "section": "Edit",
    "title": "Hold after the line",
    "one": "After the key line, stay on the listener for a second or two of nothing. That is where it lands.",
    "prompt": "After he says it, hold on her for two seconds. She does not answer. She looks down at the receipt.",
    "when": "The most important line of a scene.",
    "mistake": "A cut the instant the last word ends."
  },
  {
    "id": 19,
    "section": "Edit",
    "title": "Let the sound arrive first",
    "one": "Start the next scene's sound before its picture. Two separate clips become one piece of film.",
    "prompt": "Edit note: bring in the street noise of the next shot 12 frames before the cut.",
    "when": "Joining clips that were generated separately.",
    "mistake": "Picture and sound cut on the same frame, every time."
  },
  {
    "id": 20,
    "section": "Edit",
    "title": "No bare cuts",
    "one": "A transition counts when something causes it: an object wipes the frame, or two shapes match across the cut.",
    "prompt": "A waiter crosses close to the lens and wipes the frame. When he clears, we are in the next scene.",
    "when": "Sequences and launch films.",
    "mistake": "Plain cuts between unrelated generations."
  },
  {
    "id": 21,
    "section": "World",
    "title": "Add one flaw",
    "one": "Real sets are lived in. One smudge, one lint fleck or one water ring per frame is enough.",
    "prompt": "A fingerprint smudge on the left lens of her glasses and a ring of water under the glass.",
    "when": "Close-ups and product shots.",
    "mistake": "Spotless surfaces straight out of a catalogue."
  },
  {
    "id": 22,
    "section": "World",
    "title": "Clothes have a history",
    "one": "A real costume is aged: creased at the elbow, shaped by a bag strap, scuffed at the toe.",
    "prompt": "Her bomber jacket is cracked at the cuffs and creased at the inner elbow. His collar is slightly loosened.",
    "when": "Any shot that shows wardrobe.",
    "mistake": "Clothes that look bought this morning."
  },
  {
    "id": 23,
    "section": "World",
    "title": "Extras have somewhere to go",
    "one": "Frozen background people are the first tell. Give each group a path and a reason, and never in sync.",
    "prompt": "Background: two friends cross left to right talking, a man stops to check his phone, a couple enters late from the far door.",
    "when": "Streets, bars, offices, any public place.",
    "mistake": "Background people standing still or looping together."
  },
  {
    "id": 24,
    "section": "World",
    "title": "Keep the room where it was",
    "one": "The sofa does not move between shots. A set has a floor plan, and every angle obeys it.",
    "prompt": "Same room as the previous shot: sofa under the window on the left wall, lamp in the far right corner, door behind camera.",
    "when": "Any scene with more than one angle.",
    "mistake": "Each shot rebuilds the room from scratch."
  }
];

export const ANTI_SLOP_RECIPE_ID = "anti-slop-directing";

/**
 * @returns {DirectingRule[]}
 */
export function listDirectingRules() {
  return DIRECTING_RULES.map((r) => ({ ...r }));
}

/**
 * Compact system addon for story/spec planning (recipe chip).
 * @returns {string}
 */
export function buildAntiSlopSystemAddon() {
  const bySection = new Map();
  for (const r of DIRECTING_RULES) {
    if (!bySection.has(r.section)) bySection.set(r.section, []);
    bySection.get(r.section).push(r);
  }
  const sections = [...bySection.entries()]
    .map(([sec, items]) => {
      const lines = items
        .map((r) => `- ${r.title}: ${r.one} Avoid: ${r.mistake}`)
        .join(" ");
      return `${sec}: ${lines}`;
    })
    .join(" ");
  return [
    "You apply anti-slop directing craft (camera, frame, light, performance, edit, world).",
    "Prefer motivated camera, named light sources, continuity of sun and room, one primary motion, and human micro-behavior (blink, breath, task).",
    "When writing beat direction, include concrete craft notes — not generic cinematic adjectives.",
    sections,
  ].join(" ");
}

/**
 * Critic rubric: judge against common AI defaults.
 * @returns {string}
 */
export function buildAntiSlopCriticRubric() {
  const lines = DIRECTING_RULES.map(
    (r) => `- [${r.section}] ${r.title}: AI default "${r.mistake}" → fix toward "${r.prompt}"`,
  ).join("\n");
  return [
    "Anti-slop directing rubric (prefer defects that match these AI defaults):",
    lines,
  ].join("\n");
}

/**
 * Short clause appended to image/video generation prompts.
 * @returns {string}
 */
export function buildAntiSlopGenerationClause() {
  return [
    "Anti-slop craft",
    "motivated handheld or still camera (no unmotivated rail glide)",
    "named practical light with direction and shadow; leave some face in shadow when dramatic",
    "one primary moving subject; keep sun and room continuity with the scene",
    "human micro-behavior: blink, breath, a small task with the hands",
    "one lived-in flaw (crease, smudge, worn cuff) — not plastic perfection",
  ].join("; ");
}
