import type { SomaticState } from './somaticPhysics';

export class SomaticAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private subOsc: OscillatorNode | null = null;
  private harmonicOsc: OscillatorNode | null = null;
  private subGain: GainNode | null = null;
  private harmonicGain: GainNode | null = null;
  private ashFilter: BiquadFilterNode | null = null;
  private ashGain: GainNode | null = null;
  private ruptureOsc: OscillatorNode | null = null;
  private ruptureGain: GainNode | null = null;
  private enabled = false;

  public async toggle(): Promise<boolean> {
    if (this.enabled) {
      this.mute();
      return false;
    }
    await this.start();
    return true;
  }

  public async start(): Promise<void> {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.ctx.destination);

      // 1. Sub-harmonic obsidian drone (55 Hz A1)
      this.subOsc = this.ctx.createOscillator();
      this.subOsc.type = 'sine';
      this.subOsc.frequency.value = 55;
      this.subGain = this.ctx.createGain();
      this.subGain.gain.value = 0.22;
      this.subOsc.connect(this.subGain).connect(this.masterGain);
      this.subOsc.start();

      // 2. Yggdrasil crystalline fifth (220 Hz + subtle breath modulation)
      this.harmonicOsc = this.ctx.createOscillator();
      this.harmonicOsc.type = 'triangle';
      this.harmonicOsc.frequency.value = 164.81; // E3
      this.harmonicGain = this.ctx.createGain();
      this.harmonicGain.gain.value = 0.06;
      const harmonicFilter = this.ctx.createBiquadFilter();
      harmonicFilter.type = 'lowpass';
      harmonicFilter.frequency.value = 600;
      this.harmonicOsc.connect(harmonicFilter).connect(this.harmonicGain).connect(this.masterGain);
      this.harmonicOsc.start();

      // 3. Muspelheim volcanic ash noise buffer
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      this.ashFilter = this.ctx.createBiquadFilter();
      this.ashFilter.type = 'bandpass';
      this.ashFilter.frequency.value = 320;
      this.ashFilter.Q.value = 1.4;

      this.ashGain = this.ctx.createGain();
      this.ashGain.gain.value = 0.01;
      noiseSource.connect(this.ashFilter).connect(this.ashGain).connect(this.masterGain);
      noiseSource.start();

      // 4. Berserkergang arterial pulse oscillator
      this.ruptureOsc = this.ctx.createOscillator();
      this.ruptureOsc.type = 'sawtooth';
      this.ruptureOsc.frequency.value = 41.2;
      const ruptureFilter = this.ctx.createBiquadFilter();
      ruptureFilter.type = 'lowpass';
      ruptureFilter.frequency.value = 180;
      this.ruptureGain = this.ctx.createGain();
      this.ruptureGain.gain.value = 0.0;
      this.ruptureOsc.connect(ruptureFilter).connect(this.ruptureGain).connect(this.masterGain);
      this.ruptureOsc.start();
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.enabled = true;
    const now = this.ctx.currentTime;
    this.masterGain?.gain.cancelScheduledValues(now);
    this.masterGain?.gain.setTargetAtTime(0.38, now, 0.35);
  }

  public mute(): void {
    this.enabled = false;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0, now, 0.2);
    }
  }

  public update(state: SomaticState): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const breathMod = 0.5 + 0.5 * Math.sin(state.breathPhase);

    if (this.subGain) {
      this.subGain.gain.setTargetAtTime(0.16 + breathMod * 0.08, now, 0.1);
    }
    if (this.harmonicGain && this.harmonicOsc) {
      const coherence = Math.max(0, 1 - state.entropy * 1.4);
      this.harmonicGain.gain.setTargetAtTime(0.02 + coherence * 0.08 * breathMod, now, 0.12);
      this.harmonicOsc.frequency.setTargetAtTime(164.81 + state.rotation * 12, now, 0.15);
    }
    if (this.ashFilter && this.ashGain) {
      this.ashFilter.frequency.setTargetAtTime(240 + state.entropy * 1100, now, 0.1);
      this.ashGain.gain.setTargetAtTime(0.008 + state.entropy * 0.14, now, 0.1);
    }
    if (this.ruptureGain && this.ruptureOsc) {
      const pulse = 0.5 + 0.5 * Math.sin(state.breathPhase * 4.0);
      this.ruptureGain.gain.setTargetAtTime(
        state.intensity > 0.05 ? state.intensity * (0.12 + pulse * 0.14) : 0,
        now,
        0.08
      );
      this.ruptureOsc.frequency.setTargetAtTime(41.2 + state.intensity * 18, now, 0.1);
    }
  }

  public dispose(): void {
    this.enabled = false;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
