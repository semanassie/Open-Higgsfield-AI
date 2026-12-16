// In-app Three.js preview + MediaRecorder capture from a JSON scene.

import * as THREE from 'three';
import { normalizeScene, stubScene } from './threePlanParse.js';

function makeGeometry(kind) {
    if (kind === 'sphere') return new THREE.SphereGeometry(0.45, 32, 24);
    if (kind === 'torus') return new THREE.TorusGeometry(0.4, 0.16, 16, 48);
    return new THREE.BoxGeometry(0.8, 0.8, 0.8);
}

/**
 * Mount a looping Three.js preview into `container`.
 * @returns {{
 *   canvas: HTMLCanvasElement,
 *   play: () => void,
 *   pause: () => void,
 *   setScene: (scene: object) => void,
 *   startRecording: () => Promise<Blob>,
 *   dispose: () => void,
 * }}
 */
export function createThreePreview(container, initialScene) {
    if (!container) throw new Error('container is required');

    const canvas = document.createElement('canvas');
    canvas.className = 'w-full rounded-xl border border-white/10 bg-black';
    canvas.style.aspectRatio = '16 / 9';
    container.appendChild(canvas);

    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    const key = new THREE.DirectionalLight(0xffffff, 1.05);
    key.position.set(3, 5, 2);
    scene.add(ambient, key);

    /** @type {Array<{ mesh: THREE.Mesh, rotationSpeed: number[] }>} */
    let animated = [];
    let playing = true;
    let raf = 0;
    let lastTs = 0;
    let current = normalizeScene(initialScene || stubScene());

    const resize = () => {
        const width = Math.max(320, container.clientWidth || 640);
        const height = Math.round(width * 9 / 16);
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    };

    const clearMeshes = () => {
        for (const item of animated) {
            scene.remove(item.mesh);
            item.mesh.geometry.dispose();
            if (Array.isArray(item.mesh.material)) {
                item.mesh.material.forEach((m) => m.dispose());
            } else {
                item.mesh.material.dispose();
            }
        }
        animated = [];
    };

    const applyScene = (next) => {
        current = normalizeScene(next);
        clearMeshes();
        scene.background = new THREE.Color(current.background);
        camera.position.set(...current.camera.position);
        camera.lookAt(...current.camera.lookAt);
        for (const spec of current.meshes) {
            const geometry = makeGeometry(spec.kind);
            const material = new THREE.MeshStandardMaterial({
                color: new THREE.Color(spec.color),
                metalness: 0.15,
                roughness: 0.4,
            });
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(...spec.position);
            scene.add(mesh);
            animated.push({ mesh, rotationSpeed: spec.rotationSpeed });
        }
        resize();
        renderer.render(scene, camera);
    };

    const tick = (ts) => {
        raf = requestAnimationFrame(tick);
        if (!playing) {
            lastTs = ts;
            return;
        }
        const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        for (const item of animated) {
            item.mesh.rotation.x += item.rotationSpeed[0] * dt;
            item.mesh.rotation.y += item.rotationSpeed[1] * dt;
            item.mesh.rotation.z += item.rotationSpeed[2] * dt;
        }
        renderer.render(scene, camera);
    };

    applyScene(current);
    raf = requestAnimationFrame(tick);

    const onResize = () => resize();
    window.addEventListener('resize', onResize);

    return {
        canvas,
        play() { playing = true; },
        pause() { playing = false; },
        setScene(next) { applyScene(next); },
        getScene() { return JSON.parse(JSON.stringify(current)); },
        async startRecording() {
            const stream = canvas.captureStream(30);
            const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
                ? 'video/webm;codecs=vp9'
                : 'video/webm';
            const recorder = new MediaRecorder(stream, { mimeType: mime });
            const chunks = [];
            const done = new Promise((resolve, reject) => {
                recorder.ondataavailable = (event) => {
                    if (event.data && event.data.size) chunks.push(event.data);
                };
                recorder.onerror = () => reject(new Error('MediaRecorder failed'));
                recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
            });
            recorder.start(200);
            const ms = Math.round(current.durationSec * 1000);
            await new Promise((r) => setTimeout(r, ms));
            if (recorder.state !== 'inactive') recorder.stop();
            stream.getTracks().forEach((track) => track.stop());
            return done;
        },
        dispose() {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', onResize);
            clearMeshes();
            renderer.dispose();
            if (canvas.parentElement === container) container.removeChild(canvas);
        },
    };
}

export { stubScene, normalizeScene } from './threePlanParse.js';
