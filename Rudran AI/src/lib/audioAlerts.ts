import type { WaterStatus } from '../types/rudran';

export class VritraAudioController {
  private ctx: AudioContext | null = null;
  private intervalId: number | null = null;
  private secondaryTimeoutId: number | null = null;
  private enabled = false;
  private muted = false;
  private currentStatus: WaterStatus = 'SAFE';

  public isEnabled(): boolean {
    return this.enabled;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private async ensureContext(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return true;
  }

  public async enable(): Promise<boolean> {
    const ok = await this.ensureContext();
    if (!ok) return false;
    this.enabled = true;
    this.muted = false;
    this.syncPattern(this.currentStatus, true);
    return true;
  }

  public async playTestSound(): Promise<boolean> {
    const ok = await this.ensureContext();
    if (!ok || !this.ctx) return false;
    this.enabled = true;
    // Play a short two-tone diagnostic chirp regardless of current status
    this.playToneForce(580, 120);
    window.setTimeout(() => {
      this.playToneForce(760, 160);
    }, 160);
    return true;
  }

  public mute(): void {
    this.muted = true;
    this.clearTimers();
  }

  public unmute(): void {
    this.muted = false;
    if (this.enabled) {
      this.syncPattern(this.currentStatus, true);
    }
  }

  public updateStatus(status: WaterStatus): void {
    const changed = status !== this.currentStatus;
    this.currentStatus = status;
    this.syncPattern(status, changed);
  }

  public dispose(): void {
    this.clearTimers();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  private clearTimers(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.secondaryTimeoutId !== null) {
      window.clearTimeout(this.secondaryTimeoutId);
      this.secondaryTimeoutId = null;
    }
  }

  private playToneForce(frequencyHz: number, durationMs: number): void {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequencyHz, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  }

  private playTone(frequencyHz: number, durationMs: number): void {
    if (!this.enabled || this.muted) return;
    this.playToneForce(frequencyHz, durationMs);
  }

  private playWarningDoubleBeep(): void {
    this.playTone(680, 140);
    this.secondaryTimeoutId = window.setTimeout(() => {
      this.playTone(680, 140);
    }, 240);
  }

  private playStopLongBeep(): void {
    this.playTone(440, 480);
  }

  private syncPattern(status: WaterStatus, triggerImmediate: boolean): void {
    this.clearTimers();

    if (!this.enabled || this.muted || status === 'SAFE') {
      return;
    }

    if (status === 'WARNING') {
      if (triggerImmediate) {
        this.playWarningDoubleBeep();
      }
      this.intervalId = window.setInterval(() => {
        this.playWarningDoubleBeep();
      }, 3_600_000);
      return;
    }

    if (status === 'STOP') {
      if (triggerImmediate) {
        this.playStopLongBeep();
      }
      this.intervalId = window.setInterval(() => {
        this.playStopLongBeep();
      }, 1600);
    }
  }
}
