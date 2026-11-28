import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOrganicSpring,
  computeMovementPresetTarget,
  computePointerImpulse,
  computePointerSomaticInput,
  createInitialSomaticState,
  getDominantRealm,
  mapRange,
  stepSomaticState,
} from './somaticPhysics';

test('mapRange maps and clamps values within output bounds', () => {
  assert.equal(mapRange(0.15, 0.15, 0.5, 0, 1), 0);
  assert.equal(mapRange(0.5, 0.15, 0.5, 0, 1), 1);
  assert.equal(mapRange(0.05, 0.15, 0.5, 0, 1), 0);
  assert.equal(mapRange(0.9, 0.15, 0.5, 0, 1), 1);
  const mid = mapRange(0.325, 0.15, 0.5, 0, 1);
  assert.ok(Math.abs(mid - 0.5) < 1e-6);
});

test('applyOrganicSpring converges smoothly toward target without NaN', () => {
  let val = 0;
  let vel = 0;
  for (let i = 0; i < 240; i++) {
    const next = applyOrganicSpring(val, vel, 1, 0.04, 0.8);
    val = next.val;
    vel = next.vel;
  }
  assert.ok(Math.abs(val - 1) < 0.01);
  assert.ok(Math.abs(vel) < 0.01);
});

test('computePointerSomaticInput distinguishes unpressed drift vs pressed severing', () => {
  const passive = computePointerSomaticInput({
    isPressed: false,
    dx: 4,
    dy: 0,
    pointerX: 700,
    pointerY: 450,
    viewportWidth: 1440,
    viewportHeight: 900,
    currentRotation: 0.25,
    holdDurationMs: 0,
  });
  assert.equal(passive.intensity, 0);
  assert.equal(passive.rotation, 0.25);
  assert.ok(passive.entropy > 0 && passive.entropy <= 0.35);

  const pressed = computePointerSomaticInput({
    isPressed: true,
    dx: 12,
    dy: 16,
    pointerX: 720,
    pointerY: 900,
    viewportWidth: 1440,
    viewportHeight: 900,
    currentRotation: 0,
    holdDurationMs: 1200,
  });
  assert.equal(pressed.intensity, 1);
  assert.equal(pressed.entropy, 1);
  assert.ok(Math.abs(pressed.rotation - Math.PI / 2) < 1e-4);
});

test('stepSomaticState enters Berserkergang state under sustained adrenaline and classifies realm', () => {
  let state = createInitialSomaticState();
  assert.equal(getDominantRealm(state), 'Niflheim Stillness');

  const berserkTarget = computeMovementPresetTarget('berserkergang', 1.2);
  for (let i = 0; i < 90; i++) {
    state = stepSomaticState(state, berserkTarget, 1 / 60);
  }
  assert.equal(state.isBerserker, true);
  assert.equal(getDominantRealm(state), 'Berserkergang Rupture');

  const calmTarget = computeMovementPresetTarget('stillness', 2.0);
  for (let i = 0; i < 420; i++) {
    state = stepSomaticState(state, calmTarget, 1 / 60);
  }
  assert.equal(state.isBerserker, false);
  assert.equal(getDominantRealm(state), 'Niflheim Stillness');
});

test('computePointerImpulse flips Y coordinate and escalates heat when pressed', () => {
  const idle = computePointerImpulse(720, 0, 0, 0, 1440, 900, false, 0);
  assert.equal(idle.active, false);
  assert.equal(idle.u, 0.5);
  assert.equal(idle.v, 1);
  assert.equal(idle.heat, 0);

  const held = computePointerImpulse(360, 450, 20, -10, 1440, 900, true, 900);
  assert.equal(held.active, true);
  assert.equal(held.u, 0.25);
  assert.equal(held.v, 0.5);
  assert.ok(held.strength > 0.5);
  assert.ok(held.heat > 0.8);
});
