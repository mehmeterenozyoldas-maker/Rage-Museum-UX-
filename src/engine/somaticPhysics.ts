export type ExhibitionMovement =
  | 'live'
  | 'stillness'
  | 'equilibrium'
  | 'agitation'
  | 'berserkergang';

export type SomaticRealm =
  | 'Niflheim Stillness'
  | 'Yggdrasil Equilibrium'
  | 'Muspelheim Ash'
  | 'Berserkergang Rupture';

export interface SomaticState {
  entropy: number;
  entropyVelocity: number;
  rotation: number;
  rotationVelocity: number;
  intensity: number;
  intensityVelocity: number;
  breathPhase: number;
  isBerserker: boolean;
}

export interface SomaticTarget {
  entropy: number;
  rotation: number;
  intensity: number;
}

export interface PointerGestureInput {
  isPressed: boolean;
  dx: number;
  dy: number;
  pointerX: number;
  pointerY: number;
  viewportWidth: number;
  viewportHeight: number;
  currentRotation: number;
  holdDurationMs: number;
}

export interface MovementDefinition {
  id: ExhibitionMovement;
  numeral: string;
  title: string;
  subtitle: string;
  description: string;
}

export const EXHIBITION_MOVEMENTS: MovementDefinition[] = [
  {
    id: 'live',
    numeral: '00',
    title: 'Live Somatic',
    subtitle: 'Direct kinetic & sensory coupling',
    description:
      'Responds directly to pointer velocity, tilt angle, hold duration, or the live camera sensor.',
  },
  {
    id: 'stillness',
    numeral: '01',
    title: 'Void Mist',
    subtitle: 'Niflheim coherence',
    description:
      'Near-zero entropy allows obsidian-silver vapor to settle and fine bioluminescent capillaries to thread the boundary.',
  },
  {
    id: 'equilibrium',
    numeral: '02',
    title: 'Yggdrasil Axis',
    subtitle: 'Fragile bridge along the fault line',
    description:
      'Slow axial rotation reveals the luminous neural filaments suspended between mist and ash.',
  },
  {
    id: 'agitation',
    numeral: '03',
    title: 'Muspelheim Ash',
    subtitle: 'Pyroclastic turbulence & embers',
    description:
      'Elevated movement fractures the boundary into rolling volcanic smoke and ignites ember crevasses.',
  },
  {
    id: 'berserkergang',
    numeral: '04',
    title: 'Berserkergang',
    subtitle: 'The exposed nerve',
    description:
      'Adrenaline distortion bends space around the fault line until an arterial magma tear severs the veil.',
  },
];

export function createInitialSomaticState(): SomaticState {
  return {
    entropy: 0.04,
    entropyVelocity: 0,
    rotation: 0,
    rotationVelocity: 0,
    intensity: 0,
    intensityVelocity: 0,
    breathPhase: 0,
    isBerserker: false,
  };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function mixFloat(x: number, y: number, a: number): number {
  return x * (1 - a) + y * a;
}

export function mapRange(
  val: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number
): number {
  if (inMax === inMin) return outMin;
  const t = (val - inMin) / (inMax - inMin);
  const mapped = t * (outMax - outMin) + outMin;
  const low = Math.min(outMin, outMax);
  const high = Math.max(outMin, outMax);
  return clamp(mapped, low, high);
}

export function applyOrganicSpring(
  current: number,
  velocity: number,
  target: number,
  stiffness: number,
  damping: number,
  frameScale = 1
): { val: number; vel: number } {
  const safeScale = clamp(frameScale, 0.2, 2.5);
  const force = (target - current) * stiffness * safeScale;
  const nextVel = (velocity + force) * Math.pow(damping, safeScale);
  return {
    val: current + nextVel * safeScale,
    vel: nextVel,
  };
}

export function computePointerSomaticInput(
  input: PointerGestureInput
): SomaticTarget {
  if (!input.isPressed) {
    const speed = Math.hypot(input.dx, input.dy);
    // Gentle ambient pointer drift yields subtle entropy without severing the nerve
    const passiveEntropy = clamp(speed * 0.012, 0, 0.35);
    return {
      entropy: passiveEntropy,
      rotation: input.currentRotation,
      intensity: 0,
    };
  }

  const dragDist = Math.hypot(input.dx, input.dy);
  const entropy = clamp(dragDist * 0.05, 0, 1);

  const cx = input.viewportWidth / 2;
  const cy = input.viewportHeight / 2;
  const rotation = Math.atan2(input.pointerY - cy, input.pointerX - cx);

  // Escalate intensity smoothly while holding (reaches full rupture around 1.1s hold)
  const holdRamp = clamp(input.holdDurationMs / 1100, 0.25, 1.0);
  return {
    entropy,
    rotation,
    intensity: holdRamp,
  };
}

export function computeMovementPresetTarget(
  movement: ExhibitionMovement,
  timeSeconds: number
): SomaticTarget {
  switch (movement) {
    case 'stillness':
      return {
        entropy: 0.03 + Math.sin(timeSeconds * 0.25) * 0.02,
        rotation: Math.sin(timeSeconds * 0.12) * 0.06,
        intensity: 0.0,
      };
    case 'equilibrium':
      return {
        entropy: 0.12 + Math.sin(timeSeconds * 0.4) * 0.04,
        rotation: Math.sin(timeSeconds * 0.22) * 0.55,
        intensity: 0.0,
      };
    case 'agitation':
      return {
        entropy: 0.72 + Math.sin(timeSeconds * 1.1) * 0.16,
        rotation: Math.sin(timeSeconds * 0.45) * 0.35,
        intensity: 0.0,
      };
    case 'berserkergang':
      return {
        entropy: 0.64 + Math.sin(timeSeconds * 1.6) * 0.2,
        rotation: Math.sin(timeSeconds * 0.7) * 0.42,
        intensity: 0.85 + Math.sin(timeSeconds * 2.2) * 0.12,
      };
    case 'live':
    default:
      return {
        entropy: 0.0,
        rotation: 0.0,
        intensity: 0.0,
      };
  }
}

export function stepSomaticState(
  prev: SomaticState,
  target: SomaticTarget,
  dtSeconds: number
): SomaticState {
  // Sub-step large dt frames so physics converge at identical real-time speed
  // across 60fps hardware GPUs and throttled software WebGL renderers.
  const totalFrames = clamp(dtSeconds * 60, 0.25, 8.0);
  const steps = Math.max(1, Math.round(totalFrames));
  const subScale = totalFrames / steps;

  let entropy = prev.entropy;
  let entropyVel = prev.entropyVelocity;
  let rotation = prev.rotation;
  let rotationVel = prev.rotationVelocity;
  let intensity = prev.intensity;
  let intensityVel = prev.intensityVelocity;

  const clampedTargetEntropy = clamp(target.entropy, 0, 1);
  const clampedTargetIntensity = clamp(target.intensity, 0, 1);
  const iStiffness = clampedTargetIntensity > intensity ? 0.04 : 0.01;

  for (let i = 0; i < steps; i++) {
    const eSpring = applyOrganicSpring(
      entropy,
      entropyVel,
      clampedTargetEntropy,
      0.015,
      0.88,
      subScale
    );
    entropy = eSpring.val;
    entropyVel = eSpring.vel;

    const rSpring = applyOrganicSpring(
      rotation,
      rotationVel,
      target.rotation,
      0.02,
      0.85,
      subScale
    );
    rotation = rSpring.val;
    rotationVel = rSpring.vel;

    const iSpring = applyOrganicSpring(
      intensity,
      intensityVel,
      clampedTargetIntensity,
      iStiffness,
      0.8,
      subScale
    );
    intensity = iSpring.val;
    intensityVel = iSpring.vel;
  }

  const clampedEntropy = clamp(entropy, 0, 1);
  const clampedIntensity = clamp(intensity, 0, 1);

  const breathSpeed = mixFloat(0.008, 0.04, clampedEntropy) * totalFrames;
  const nextBreathPhase = prev.breathPhase + breathSpeed;

  // Hysteresis prevents rapid flicker around the 0.30 threshold
  const isBerserker = prev.isBerserker
    ? clampedIntensity > 0.24
    : clampedIntensity > 0.32;

  return {
    entropy: clampedEntropy,
    entropyVelocity: entropyVel,
    rotation,
    rotationVelocity: rotationVel,
    intensity: clampedIntensity,
    intensityVelocity: intensityVel,
    breathPhase: nextBreathPhase,
    isBerserker,
  };
}

export interface PointerImpulse {
  active: boolean;
  u: number;
  v: number;
  vx: number;
  vy: number;
  strength: number;
  heat: number;
}

export function computePointerImpulse(
  pointerX: number,
  pointerY: number,
  dx: number,
  dy: number,
  viewportWidth: number,
  viewportHeight: number,
  isPressed: boolean,
  holdDurationMs: number
): PointerImpulse {
  const safeW = Math.max(1, viewportWidth);
  const safeH = Math.max(1, viewportHeight);
  const u = clamp(pointerX / safeW, 0, 1);
  // Flip Y to match WebGL bottom-left UV origin
  const v = clamp(1 - pointerY / safeH, 0, 1);
  const speed = Math.hypot(dx, dy);
  const vx = clamp(dx / safeW, -0.08, 0.08);
  const vy = clamp(-dy / safeH, -0.08, 0.08);
  const active = isPressed || speed > 0.4;
  const strength = isPressed
    ? clamp(0.45 + speed * 0.03, 0.45, 1.0)
    : clamp(speed * 0.025, 0, 0.55);
  const heat = isPressed ? clamp(0.25 + holdDurationMs / 1000, 0.25, 1.0) : 0;
  return { active, u, v, vx, vy, strength, heat };
}

export function getDominantRealm(state: SomaticState): SomaticRealm {
  if (state.isBerserker || state.intensity >= 0.32) {
    return 'Berserkergang Rupture';
  }
  if (state.entropy >= 0.42) {
    return 'Muspelheim Ash';
  }
  if (Math.abs(state.rotation) >= 0.2 || state.entropy >= 0.14) {
    return 'Yggdrasil Equilibrium';
  }
  return 'Niflheim Stillness';
}
