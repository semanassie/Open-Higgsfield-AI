// In-app WebGL2 fullscreen shader preview + MediaRecorder capture.

import { getShaderPreset } from './shaderPresets.js';
import { normalizeShaderPlan, stubShaderPlan } from './shaderPlanParse.js';

const VERT = `#version 300 es
layout(location = 0) in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

function wrapFragment(body) {
    return `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform float iTime;
uniform vec4 iMouse;
uniform float uSpeed;
uniform float uIntensity;
out vec4 fragColor;
${body}
void main() {
  mainImage(fragColor, gl_FragCoord.xy);
}`;
}

function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const info = gl.getShaderInfoLog(shader) || 'compile failed';
        gl.deleteShader(shader);
        throw new Error(info);
    }
    return shader;
}

function linkProgram(gl, vertSrc, fragSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const info = gl.getProgramInfoLog(program) || 'link failed';
        gl.deleteProgram(program);
        throw new Error(info);
    }
    return program;
}

/**
 * Mount a looping WebGL2 shader preview into `container`.
 */
export function createShaderPreview(container, initialPlan) {
    if (!container) throw new Error('container is required');

    const canvas = document.createElement('canvas');
    canvas.className = 'w-full rounded-xl border border-white/10 bg-black';
    canvas.style.aspectRatio = '16 / 9';
    container.appendChild(canvas);

    const gl = canvas.getContext('webgl2', {
        antialias: false,
        preserveDrawingBuffer: true,
        alpha: false,
    });
    if (!gl) throw new Error('WebGL2 is not available');

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -1, -1, 3, -1, -1, 3,
    ]), gl.STATIC_DRAW);

    let program = null;
    let locs = {};
    let playing = true;
    let raf = 0;
    let startMs = performance.now();
    let pausedAt = 0;
    let current = normalizeShaderPlan(initialPlan || stubShaderPlan());
    let lastError = null;

    const resize = () => {
        const width = Math.max(320, container.clientWidth || 640);
        const height = Math.round(width * 9 / 16);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const bindProgram = (nextProgram) => {
        if (program) gl.deleteProgram(program);
        program = nextProgram;
        gl.useProgram(program);
        const aPos = gl.getAttribLocation(program, 'aPos');
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
        locs = {
            iResolution: gl.getUniformLocation(program, 'iResolution'),
            iTime: gl.getUniformLocation(program, 'iTime'),
            iMouse: gl.getUniformLocation(program, 'iMouse'),
            uSpeed: gl.getUniformLocation(program, 'uSpeed'),
            uIntensity: gl.getUniformLocation(program, 'uIntensity'),
        };
    };

    const applyPlan = (next) => {
        const plan = normalizeShaderPlan(next);
        const preset = getShaderPreset(plan.presetId);
        try {
            const frag = wrapFragment(preset.source);
            const linked = linkProgram(gl, VERT, frag);
            bindProgram(linked);
            current = plan;
            lastError = null;
            startMs = performance.now() - pausedAt;
        } catch (error) {
            lastError = error.message || String(error);
            if (!program) {
                const fallback = stubShaderPlan();
                const fbPreset = getShaderPreset(fallback.presetId);
                const linked = linkProgram(gl, VERT, wrapFragment(fbPreset.source));
                bindProgram(linked);
                current = fallback;
            }
            throw error;
        }
        resize();
    };

    const draw = (now) => {
        if (!program) return;
        const elapsed = playing ? (now - startMs) / 1000 : pausedAt / 1000;
        gl.useProgram(program);
        gl.uniform3f(locs.iResolution, canvas.width, canvas.height, 1);
        gl.uniform1f(locs.iTime, elapsed);
        gl.uniform4f(locs.iMouse, 0, 0, 0, 0);
        gl.uniform1f(locs.uSpeed, current.uniforms.uSpeed);
        gl.uniform1f(locs.uIntensity, current.uniforms.uIntensity);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const tick = (now) => {
        raf = requestAnimationFrame(tick);
        if (!playing) return;
        draw(now);
    };

    applyPlan(current);
    resize();
    raf = requestAnimationFrame(tick);

    const onResize = () => {
        resize();
        draw(performance.now());
    };
    window.addEventListener('resize', onResize);

    return {
        canvas,
        play() {
            if (playing) return;
            startMs = performance.now() - pausedAt;
            playing = true;
        },
        pause() {
            if (!playing) return;
            pausedAt = performance.now() - startMs;
            playing = false;
        },
        setPlan(next) {
            applyPlan(next);
        },
        getPlan() {
            return JSON.parse(JSON.stringify(current));
        },
        getLastError() {
            return lastError;
        },
        async startRecording() {
            const wasPlaying = playing;
            this.play();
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
            if (!wasPlaying) this.pause();
            return done;
        },
        dispose() {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', onResize);
            if (program) gl.deleteProgram(program);
            if (buffer) gl.deleteBuffer(buffer);
            if (canvas.parentElement === container) container.removeChild(canvas);
        },
    };
}

export { stubShaderPlan, normalizeShaderPlan } from './shaderPlanParse.js';
