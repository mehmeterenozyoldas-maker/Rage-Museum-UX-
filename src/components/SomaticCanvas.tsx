import { useEffect, useRef } from 'react';
import {
  clamp,
  computeMovementPresetTarget,
  computePointerImpulse,
  computePointerSomaticInput,
  createInitialSomaticState,
  getDominantRealm,
  stepSomaticState,
  type ExhibitionMovement,
  type SomaticRealm,
  type SomaticState,
  type SomaticTarget,
} from '../engine/somaticPhysics';
import { UlfrWebGLPipeline } from '../engine/ulfrPipeline';
import type { LocalCameraSomaticSensor } from '../engine/cameraSensor';
import type { SomaticAudioEngine } from '../engine/webAudioEngine';

export interface SomaticTelemetrySnapshot {
  entropy: number;
  intensity: number;
  rotation: number;
  breathPhase: number;
  isBerserker: boolean;
  realm: SomaticRealm;
}

interface SomaticCanvasProps {
  movement: ExhibitionMovement;
  isManualSeverActive: boolean;
  isCameraActive: boolean;
  cameraSensor: LocalCameraSomaticSensor;
  audioEngine: SomaticAudioEngine;
  onTelemetryUpdate: (snapshot: SomaticTelemetrySnapshot) => void;
}

function detectSoftwareWebGL(gl: WebGLRenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(renderer);
  } catch {
    return false;
  }
}

export function SomaticCanvas({
  movement,
  isManualSeverActive,
  isCameraActive,
  cameraSensor,
  audioEngine,
  onTelemetryUpdate,
}: SomaticCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const movementRef = useRef<ExhibitionMovement>(movement);
  const manualSeverRef = useRef<boolean>(isManualSeverActive);
  const cameraActiveRef = useRef<boolean>(isCameraActive);
  const cameraSensorRef = useRef(cameraSensor);
  const audioEngineRef = useRef(audioEngine);
  const telemetryCallbackRef = useRef(onTelemetryUpdate);

  movementRef.current = movement;
  manualSeverRef.current = isManualSeverActive;
  cameraActiveRef.current = isCameraActive;
  cameraSensorRef.current = cameraSensor;
  audioEngineRef.current = audioEngine;
  telemetryCallbackRef.current = onTelemetryUpdate;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
      }) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) return;

    const isSoftwareGl = detectSoftwareWebGL(gl);
    const dprCap = isSoftwareGl ? 0.55 : Math.min(window.devicePixelRatio || 1, 1.5);

    let pipeline: UlfrWebGLPipeline;
    try {
      pipeline = new UlfrWebGLPipeline(gl, isSoftwareGl);
    } catch (err) {
      console.error('WebGL pipeline initialization failed:', err);
      return;
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(2, Math.floor(rect.width * dprCap));
      const height = Math.max(2, Math.floor(rect.height * dprCap));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      pipeline.resize(canvas.width, canvas.height);
    };

    resize();
    window.addEventListener('resize', resize);

    let somaticState: SomaticState = createInitialSomaticState();
    const pointer = {
      isPressed: false,
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      prevX: window.innerWidth / 2,
      prevY: window.innerHeight / 2,
      pressStartMs: 0,
    };

    const keys = {
      space: false,
      left: false,
      right: false,
      up: false,
      down: false,
      tiltOffset: 0,
      agitationBoost: 0,
    };

    const onPointerDown = (e: PointerEvent) => {
      pointer.isPressed = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.prevX = e.clientX;
      pointer.prevY = e.clientY;
      pointer.pressStartMs = performance.now();
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    const onPointerUp = () => {
      pointer.isPressed = false;
      pointer.pressStartMs = 0;
    };

    const onWheel = (e: WheelEvent) => {
      keys.tiltOffset = clamp(keys.tiltOffset + e.deltaY * 0.0008, -1.2, 1.2);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        keys.space = true;
      } else if (e.code === 'ArrowLeft') {
        keys.left = true;
      } else if (e.code === 'ArrowRight') {
        keys.right = true;
      } else if (e.code === 'ArrowUp') {
        keys.up = true;
      } else if (e.code === 'ArrowDown') {
        keys.down = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        keys.space = false;
      } else if (e.code === 'ArrowLeft') {
        keys.left = false;
      } else if (e.code === 'ArrowRight') {
        keys.right = false;
      } else if (e.code === 'ArrowUp') {
        keys.up = false;
      } else if (e.code === 'ArrowDown') {
        keys.down = false;
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let lastTimeMs = performance.now();
    let lastDrawMs = 0;
    let lastHudEmitMs = 0;
    const minFrameIntervalMs = isSoftwareGl ? 85 : 0;

    const renderLoop = (nowMs: number) => {
      rafId = window.requestAnimationFrame(renderLoop);

      if (minFrameIntervalMs > 0 && nowMs - lastDrawMs < minFrameIntervalMs) {
        return;
      }

      const dtSeconds = clamp((nowMs - lastTimeMs) / 1000, 0.004, 0.095);
      lastTimeMs = nowMs;
      lastDrawMs = nowMs;

      if (keys.left) keys.tiltOffset = clamp(keys.tiltOffset - dtSeconds * 0.9, -1.2, 1.2);
      if (keys.right) keys.tiltOffset = clamp(keys.tiltOffset + dtSeconds * 0.9, -1.2, 1.2);
      if (keys.up) keys.agitationBoost = clamp(keys.agitationBoost + dtSeconds * 0.85, 0, 1);
      else if (keys.down) keys.agitationBoost = clamp(keys.agitationBoost - dtSeconds * 0.85, 0, 1);
      else keys.agitationBoost = Math.max(0, keys.agitationBoost - dtSeconds * 0.25);

      const dx = pointer.x - pointer.prevX;
      const dy = pointer.y - pointer.prevY;
      pointer.prevX = pointer.x;
      pointer.prevY = pointer.y;

      const holdMs = pointer.isPressed ? nowMs - pointer.pressStartMs : 0;
      const currentMovement = movementRef.current;
      let target: SomaticTarget;

      if (currentMovement !== 'live') {
        target = computeMovementPresetTarget(currentMovement, nowMs / 1000);
      } else if (cameraActiveRef.current) {
        const camSample = cameraSensorRef.current.sample(somaticState.rotation);
        const pointerSample = computePointerSomaticInput({
          isPressed: pointer.isPressed,
          dx,
          dy,
          pointerX: pointer.x,
          pointerY: pointer.y,
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          currentRotation: somaticState.rotation,
          holdDurationMs: holdMs,
        });

        target = camSample
          ? {
              entropy: Math.max(camSample.entropy, pointerSample.entropy),
              rotation: pointer.isPressed ? pointerSample.rotation : camSample.rotation,
              intensity: Math.max(camSample.intensity, pointerSample.intensity),
            }
          : pointerSample;
      } else {
        target = computePointerSomaticInput({
          isPressed: pointer.isPressed,
          dx,
          dy,
          pointerX: pointer.x,
          pointerY: pointer.y,
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          currentRotation: somaticState.rotation,
          holdDurationMs: holdMs,
        });
      }

      if (manualSeverRef.current || keys.space) {
        target = {
          entropy: Math.max(target.entropy, 0.58),
          rotation: target.rotation,
          intensity: 1.0,
        };
      }

      if (keys.agitationBoost > 0.01) {
        target.entropy = clamp(target.entropy + keys.agitationBoost, 0, 1);
      }
      if (Math.abs(keys.tiltOffset) > 0.001 && !pointer.isPressed && currentMovement === 'live') {
        target.rotation = keys.tiltOffset;
      }

      somaticState = stepSomaticState(somaticState, target, dtSeconds);
      audioEngineRef.current.update(somaticState);

      const impulse = computePointerImpulse(
        pointer.x,
        pointer.y,
        dx,
        dy,
        window.innerWidth,
        window.innerHeight,
        pointer.isPressed,
        holdMs
      );

      pipeline.render(
        canvas.width,
        canvas.height,
        nowMs / 1000,
        dtSeconds,
        somaticState,
        impulse
      );

      if (nowMs - lastHudEmitMs >= 100) {
        lastHudEmitMs = nowMs;
        const realm = getDominantRealm(somaticState);
        document.body.dataset.realm = realm;
        document.body.dataset.berserker = somaticState.isBerserker ? 'true' : 'false';
        telemetryCallbackRef.current({
          entropy: somaticState.entropy,
          intensity: somaticState.intensity,
          rotation: somaticState.rotation,
          breathPhase: somaticState.breathPhase,
          isBerserker: somaticState.isBerserker,
          realm,
        });
      }
    };

    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      pipeline.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="somatic-canvas"
      aria-label="Interactive somatic fluid artwork canvas"
      className="fixed inset-0 h-full w-full cursor-crosshair touch-none select-none bg-[#050507]"
    />
  );
}
