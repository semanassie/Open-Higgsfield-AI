/* global THREE, ShortsCore, ShortsRoom, ShortsAnimal, ShortsFx, ShortsTimeline */
(function (global) {
  let room = null;
  let animal = null;
  let timeline = null;
  const _look = new THREE.Vector3();
  const _from = new THREE.Vector3();
  const _to = new THREE.Vector3();
  const _pos = new THREE.Vector3();

  function loadJsonSync(path) {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', path, false);
      xhr.send(null);
      if (xhr.status >= 200 && xhr.status < 300 || xhr.status === 0) {
        return JSON.parse(xhr.responseText);
      }
    } catch {
      /* file:// or missing */
    }
    return null;
  }

  function boot(briefOverride, voiceOverride) {
    ShortsCore.initCore();
    const { scene } = ShortsCore.state;
    const brief = briefOverride || loadJsonSync('./brief.json') || {
      animal: 'snake',
      props: ['lid', 'heat_mat', 'hide_a', 'bowl'],
      beats: [{ id: 'hook', kind: 'hook', sentences: ['Empty tank.', 'Add a lid.'] }],
      cues: [{ id: 'lid', sentenceIndex: 1, word: 'lid' }],
      format: { fps: 30 },
    };
    const voice = voiceOverride
      || (typeof window.SHORTS_VOICE === 'object' ? window.SHORTS_VOICE : null)
      || loadJsonSync('./data/vo.json');
    timeline = ShortsTimeline.buildTimeline(brief, voice && voice.sentences ? voice : null);
    ShortsCore.state.brief = brief;
    ShortsCore.state.voice = voice;
    ShortsCore.state.duration = timeline.duration;
    ShortsCore.state.fps = brief.format?.fps || 30;

    room = ShortsRoom.buildRoom(scene);
    animal = ShortsAnimal.buildAnimal(brief.animal || 'snake');
    scene.add(animal.group);

    global.__shorts = { brief, voice, timeline, room, animal };
    return global.__shorts;
  }

  function renderOut(t) {
    if (!ShortsCore.state.ready) boot();
    const { renderer, scene, camera } = ShortsCore.state;
    const dur = timeline?.duration || ShortsCore.state.duration || 108;
    const time = Math.max(0, Math.min(dur - 0.001, Number(t) || 0));
    const shot = ShortsTimeline.shotAt(timeline, time);
    ShortsFx.clearOverlay();

    if (shot) {
      const u = ShortsCore.easeInOut(
        Math.min(1, Math.max(0, (time - shot.start) / Math.max(0.05, shot.end - shot.start))),
      );
      _from.set(shot.camFrom.x, shot.camFrom.y, shot.camFrom.z);
      _to.set(shot.camTo.x, shot.camTo.y, shot.camTo.z);
      ShortsCore.lerpVec3(_pos, _from, _to, u);
      camera.position.copy(_pos);
      _look.set(shot.lookAt.x, shot.lookAt.y, shot.lookAt.z);
      camera.lookAt(_look);

      ShortsAnimal.poseAnimal(animal, time, shot);
      ShortsFx.drawCaption(shot.words, time, shot.start);
      if (shot.nameTag) ShortsFx.drawNameTag(shot.nameTag, time, shot.start + 0.2);
      if (shot.showTicks) ShortsFx.drawTicks(time, shot.start + 0.15);
      if (shot.showThought) ShortsFx.drawThought(time, shot.start + 0.1);
    }

    const clearSet = shot?.clearSet && time > shot.start + (shot.end - shot.start) * 0.55;
    for (const [id, mesh] of Object.entries(room.props)) {
      const appearAt = timeline.cueTimes[id];
      let scale = 0;
      if (Number.isFinite(appearAt) && !clearSet) {
        scale = ShortsCore.popScale(time, appearAt);
      }
      // Keep props that already appeared unless clearing for loop
      if (!clearSet && Number.isFinite(appearAt) && time >= appearAt) {
        scale = Math.max(scale, ShortsCore.popScale(time, appearAt));
      }
      mesh.scale.setScalar(scale);
      mesh.visible = scale > 0.001;
    }

    // Day wash
    const wash = 0.08 * Math.sin(time * 0.15);
    renderer.setClearColor(new THREE.Color(0xb8d4c8).offsetHSL(0, 0, wash), 1);
    renderer.render(scene, camera);
    return {
      t: time,
      duration: dur,
      fps: ShortsCore.state.fps,
      shot: shot?.index ?? -1,
    };
  }

  function getFrameJpeg(quality) {
    const stage = ShortsCore.state.renderer.domElement;
    const overlay = ShortsCore.state.overlay;
    const tmp = document.createElement('canvas');
    tmp.width = ShortsCore.W;
    tmp.height = ShortsCore.H;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(stage, 0, 0);
    if (overlay) tctx.drawImage(overlay, 0, 0);
    return tmp.toDataURL('image/jpeg', quality == null ? 0.92 : quality);
  }

  function getInfo() {
    if (!timeline) boot();
    return {
      duration: timeline.duration,
      fps: ShortsCore.state.fps || 30,
      frames: Math.round(timeline.duration * (ShortsCore.state.fps || 30)),
      shots: timeline.shots.map((s) => ({ index: s.index, start: s.start, end: s.end, mid: s.mid })),
    };
  }

  global.renderOut = renderOut;
  global.bootShorts = boot;
  global.getFrameJpeg = getFrameJpeg;
  global.getShortsInfo = getInfo;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => boot());
  } else {
    boot();
  }
})(window);
