import { clamp, type SomaticTarget } from './somaticPhysics';

export type CameraSensorStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'denied'
  | 'unavailable';

export class LocalCameraSomaticSensor {
  private stream: MediaStream | null = null;
  private video: HTMLVideoElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private prevFrame: Uint8ClampedArray | null = null;
  private active = false;

  public async start(): Promise<CameraSensorStatus> {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      return 'unavailable';
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
        audio: false,
      });

      this.video = document.createElement('video');
      this.video.srcObject = this.stream;
      this.video.muted = true;
      this.video.playsInline = true;
      await this.video.play();

      this.canvas = document.createElement('canvas');
      this.canvas.width = 64;
      this.canvas.height = 48;
      this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
      this.prevFrame = null;
      this.active = true;
      return 'active';
    } catch {
      this.stop();
      return 'denied';
    }
  }

  public sample(currentRotation: number): SomaticTarget | null {
    if (!this.active || !this.video || !this.ctx || !this.canvas) return null;
    if (this.video.readyState < 2) return null;

    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.save();
    this.ctx.scale(-1, 1);
    this.ctx.drawImage(this.video, -w, 0, w, h);
    this.ctx.restore();

    const frame = this.ctx.getImageData(0, 0, w, h).data;
    if (!this.prevFrame) {
      this.prevFrame = new Uint8ClampedArray(frame);
      return { entropy: 0.05, rotation: currentRotation, intensity: 0 };
    }

    let motionEnergy = 0;
    let weightedX = 0;
    let weightedY = 0;
    let weightSum = 0;
    let centerBurst = 0;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const lum = (frame[idx] + frame[idx + 1] + frame[idx + 2]) / 3;
        const prevLum =
          (this.prevFrame[idx] + this.prevFrame[idx + 1] + this.prevFrame[idx + 2]) / 3;
        const diff = Math.abs(lum - prevLum);
        motionEnergy += diff;

        if (diff > 14) {
          weightedX += (x / w - 0.5) * diff;
          weightedY += (y / h - 0.5) * diff;
          weightSum += diff;
        }

        // Detect rapid central facial/mouth motion burst
        if (x > w * 0.3 && x < w * 0.7 && y > h * 0.45 && y < h * 0.85 && diff > 24) {
          centerBurst += diff;
        }
      }
    }

    this.prevFrame.set(frame);

    const avgMotion = motionEnergy / (w * h);
    const entropy = clamp((avgMotion - 2.2) / 18, 0, 1);

    let rotation = currentRotation;
    if (weightSum > 800) {
      const cx = weightedX / weightSum;
      rotation = clamp(cx * 2.2, -0.85, 0.85);
    }

    const intensity = clamp((centerBurst / (w * h * 0.16) - 6) / 24, 0, 1);

    return { entropy, rotation, intensity };
  }

  public stop(): void {
    this.active = false;
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    this.video = null;
    this.canvas = null;
    this.ctx = null;
    this.prevFrame = null;
  }
}
