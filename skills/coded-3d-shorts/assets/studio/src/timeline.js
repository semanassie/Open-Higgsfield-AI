/* global ShortsCore */
(function (global) {
  function flattenSentences(brief) {
    const out = [];
    for (const beat of brief.beats || []) {
      for (const s of beat.sentences || []) out.push({ text: s, kind: beat.kind, beatId: beat.id });
    }
    return out;
  }

  /**
   * Build shots from brief + optional voice timings.
   * Voice shape: { duration, sentences: [{ start, end, words: [{ text, start, end }] }] }
   */
  function buildTimeline(brief, voice) {
    const sentences = flattenSentences(brief);
    const shots = [];
    const cueTimes = {};

    let fallbackT = 0;
    for (let i = 0; i < sentences.length; i++) {
      const vo = voice?.sentences?.[i];
      const start = vo ? Number(vo.start) : fallbackT;
      const end = vo ? Number(vo.end) : start + Math.max(1.4, sentences[i].text.split(/\s+/).length / 3.5);
      fallbackT = end + 0.17;

      const mid = (start + end) / 2;
      const angle = (i % 5) * 0.15;
      const camFrom = {
        x: 2.2 + Math.sin(angle) * 0.4,
        y: 1.8 + (i % 3) * 0.15,
        z: 4.0 + Math.cos(angle) * 0.3,
      };
      const camTo = {
        x: camFrom.x - 0.25,
        y: camFrom.y + 0.08,
        z: camFrom.z - 0.2,
      };

      let animalAction = 'idle';
      const lower = sentences[i].text.toLowerCase();
      if (/strike|fierce|attack/.test(lower)) animalAction = 'strike';
      else if (/climb|surf|glass/.test(lower)) animalAction = 'climb';
      else if (/coil|hide|settles/.test(lower)) animalAction = 'coil';

      shots.push({
        index: i,
        start,
        end,
        mid,
        text: sentences[i].text,
        kind: sentences[i].kind,
        camFrom,
        camTo,
        lookAt: { x: 0.2, y: 0.95, z: 0 },
        animalPos: { x: 0.2, y: 0.55, z: 0.05 },
        animalAction,
        words: Array.isArray(vo?.words) ? vo.words : approximateWords(sentences[i].text, start, end),
        showTicks: sentences[i].kind === 'falseEnding' && /everything/.test(lower),
        showThought: sentences[i].kind === 'loop' && /need|why|gradient|fact/.test(lower),
        nameTag: /that's the|thats the/i.test(sentences[i].text)
          ? sentences[i].text.replace(/^.*?(that's the|thats the)\s*/i, '').replace(/\.$/, '')
          : '',
      });
    }

    for (const cue of brief.cues || []) {
      const shot = shots[cue.sentenceIndex];
      if (!shot) continue;
      const word = String(cue.word || '').toLowerCase();
      const hit = shot.words.find((w) => w.text.toLowerCase().includes(word));
      cueTimes[cue.id] = hit ? hit.start : shot.start + (shot.end - shot.start) * 0.45;
    }

    const duration = voice?.duration
      || (shots.length ? shots[shots.length - 1].end + 0.5 : 108);

    // Loop: last shot pulls camera home and clears props via emptyAt
    if (shots.length) {
      shots[shots.length - 1].clearSet = true;
      shots[shots.length - 1].camTo = { ...shots[0].camFrom };
    }

    return { shots, cueTimes, duration, sentences };
  }

  function approximateWords(sentence, start, end) {
    const parts = String(sentence).split(/\s+/).filter(Boolean);
    const span = Math.max(0.2, end - start);
    return parts.map((text, i) => {
      const a = start + (i / parts.length) * span;
      const b = start + ((i + 1) / parts.length) * span;
      return { text: text.replace(/[^\w'-]/g, ''), start: a, end: b };
    });
  }

  function shotAt(timeline, t) {
    const shots = timeline.shots || [];
    for (const s of shots) {
      if (t >= s.start && t < s.end) return s;
    }
    return shots[shots.length - 1] || null;
  }

  global.ShortsTimeline = { buildTimeline, shotAt, flattenSentences, approximateWords };
})(window);
