/* global THREE */
(function (global) {
  const W = 1080;
  const H = 1920;

  const state = {
    renderer: null,
    scene: null,
    camera: null,
    overlay: null,
    overlayCtx: null,
    ready: false,
    brief: null,
    voice: null,
    duration: 108,
    fps: 30,
  };

  function toonMaterial(hex, opts = {}) {
    const color = new THREE.Color(hex);
    // Lambert reads as flat-ish under hemisphere light without needing a toon gradient map.
    return new THREE.MeshLambertMaterial({
      color,
      transparent: !!opts.transparent,
      opacity: opts.opacity == null ? 1 : opts.opacity,
      depthWrite: opts.depthWrite !== false,
    });
  }

  function softShadow(w, d) {
    const geo = new THREE.CircleGeometry(Math.max(w, d) * 0.55, 24);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.01;
    return mesh;
  }

  function initCore() {
    const canvas = document.getElementById('stage');
    const overlay = document.getElementById('overlay');
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: true,
      alpha: false,
    });
    renderer.setSize(W, H, false);
    renderer.setPixelRatio(1);
    renderer.setClearColor(0xb8d4c8, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xb8d4c8, 8, 18);

    const camera = new THREE.PerspectiveCamera(28, W / H, 0.1, 40);
    camera.position.set(2.4, 2.1, 4.2);
    camera.lookAt(0.2, 0.9, 0);

    const hemi = new THREE.HemisphereLight(0xfff2e0, 0x6a7a70, 1.1);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 0.55);
    key.position.set(3, 6, 2);
    scene.add(key);

    state.renderer = renderer;
    state.scene = scene;
    state.camera = camera;
    state.overlay = overlay;
    state.overlayCtx = overlay.getContext('2d');
    state.ready = true;
    return state;
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpVec3(out, a, b, t) {
    out.x = lerp(a.x, b.x, t);
    out.y = lerp(a.y, b.y, t);
    out.z = lerp(a.z, b.z, t);
    return out;
  }

  function popScale(t, appearAt, dur = 0.35) {
    if (t < appearAt) return 0;
    const u = Math.min(1, (t - appearAt) / dur);
    const over = u < 0.7 ? easeInOut(u / 0.7) * 1.12 : lerp(1.12, 1, (u - 0.7) / 0.3);
    return over;
  }

  global.ShortsCore = {
    W,
    H,
    state,
    initCore,
    toonMaterial,
    softShadow,
    easeInOut,
    lerp,
    lerpVec3,
    popScale,
  };
})(window);
