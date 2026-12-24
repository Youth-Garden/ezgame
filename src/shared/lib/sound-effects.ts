class SoundManager {
  private ctx: AudioContext | null = null;
  private enabled = true;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(value: boolean) {
    this.enabled = value;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private fileCache = new Map<string, HTMLAudioElement>();
  private failedFiles = new Set<string>();

  /**
   * Play a curated CC0 sound file from /sounds (see public/sounds/LICENSE-SOUNDS.md).
   * Returns true when playback was dispatched; false means the caller should
   * fall back to its synthesized tone. Files that fail to load are remembered
   * so later calls fall back immediately.
   */
  private playFile(name: string, volume = 0.5): boolean {
    if (!this.enabled) return false;
    if (typeof window === 'undefined') return false;
    if (this.failedFiles.has(name)) return false;
    try {
      let audio = this.fileCache.get(name);
      if (!audio) {
        audio = new Audio(`/sounds/${name}`);
        audio.preload = 'auto';
        audio.addEventListener('error', () => {
          this.failedFiles.add(name);
        });
        this.fileCache.set(name, audio);
      }
      if (audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
        this.failedFiles.add(name);
        return false;
      }
      const player = audio.cloneNode() as HTMLAudioElement;
      player.addEventListener('error', () => {
        this.failedFiles.add(name);
      });
      player.volume = volume;
      const playback = player.play();
      if (playback) playback.catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  /** Play any curated file in /sounds by name (no synthesized fallback). */
  public playFileSound(name: string, volume = 0.5) {
    this.playFile(name, volume);
  }

  public playMoveSound(player: 'X' | 'O') {
    if (!this.enabled) return;
    if (this.playFile('board-place.ogg', 0.5)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = player === 'X' ? 'sine' : 'triangle';
      const freq = player === 'X' ? 523.25 : 659.25;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(
        freq * 0.8,
        ctx.currentTime + 0.08,
      );

      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch {
      // Audio playback failed silently
    }
  }

  public playWinFanfare() {
    if (!this.enabled) return;
    if (this.playFile('game-win.ogg', 0.55)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        const startTime = ctx.currentTime + index * 0.1;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.22, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.35);
      });
    } catch {
      // Audio playback failed silently
    }
  }

  public playRematchSound() {
    if (!this.enabled) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch {
      // Audio playback failed silently
    }
  }

  public playDrawTone() {
    if (!this.enabled) return;
    if (this.playFile('game-draw.ogg', 0.5)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(350, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch {
      // Audio playback failed silently
    }
  }

  public playTimerTickSound() {
    if (!this.enabled) return;
    if (this.playFile('turn-tick.ogg', 0.45)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {
      // Audio playback failed silently
    }
  }

  public playLoseTone() {
    if (!this.enabled) return;
    if (this.playFile('game-lose.ogg', 0.5)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const notes = [440, 370, 311];
      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        const startTime = ctx.currentTime + index * 0.12;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.12, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.25);
      });
    } catch {
      // Audio playback failed silently
    }
  }

  /**
   * Sound effect for moving a chess / xiangqi piece (wooden clack on board)
   */
  public playPieceDropSound() {
    if (!this.enabled) return;
    if (this.playFile('board-place.ogg', 0.6)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.06);

      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } catch {
      // Audio playback failed silently
    }
  }

  /**
   * Sound effect for capturing an opponent piece (stronger impact)
   */
  public playPieceCaptureSound() {
    if (!this.enabled) return;
    if (this.playFile('board-capture.ogg', 0.65)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      // Primary punch
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(320, ctx.currentTime);
      osc1.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.1);

      gain1.gain.setValueAtTime(0.4, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);

      osc1.start();
      osc1.stop(ctx.currentTime + 0.12);

      // Higher crack snap
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(700, ctx.currentTime);
      osc2.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.05);

      gain2.gain.setValueAtTime(0.2, ctx.currentTime);
      gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

      osc2.connect(gain2);
      gain2.connect(ctx.destination);

      osc2.start();
      osc2.stop(ctx.currentTime + 0.06);
    } catch {
      // Audio playback failed silently
    }
  }

  /**
   * Alert chime when a King/General is in Check (Chiếu tướng)
   */
  public playCheckAlertSound() {
    if (!this.enabled) return;
    if (this.playFile('board-check.ogg', 0.55)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      [600, 750].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + idx * 0.08;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.25, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        osc.stop(start + 0.15);
      });
    } catch {
      // Audio playback failed silently
    }
  }

  /**
   * Sound effect for Billiards cue ball hit (tiếng cơ gõ vào bi cái)
   */
  public playCueHitSound() {
    if (!this.enabled) return;
    if (this.playFile('bida-cue-hit.ogg', 0.6)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(380, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.05);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {
      // Audio playback failed silently
    }
  }

  /**
   * Sound effect for ball collision in Billiards (tiếng 2 bi va chạm lách cách)
   */
  public playBallCollisionSound() {
    if (!this.enabled) return;
    if (this.playFile('bida-ball-hit.ogg', 0.55)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(1400, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(450, ctx.currentTime + 0.04);

      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.04);
    } catch {
      // Audio playback failed silently
    }
  }

  /**
   * Sound effect for pocketing a ball in Billiards (tiếng bi rơi tõm vào lỗ)
   */
  public playBidaPocketSound() {
    if (!this.enabled) return;
    if (this.playFile('bida-pocket.ogg', 0.65)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.12);

      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch {
      // Audio playback failed silently
    }
  }

  /**
   * Wolf howl for the start of a Werewolf night (sine glide up, then down)
   */
  public playWolfHowlSound() {
    if (!this.enabled) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const startTime = ctx.currentTime;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, startTime);
      osc.frequency.exponentialRampToValueAtTime(740, startTime + 0.35);
      osc.frequency.exponentialRampToValueAtTime(420, startTime + 0.8);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.16, startTime + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.85);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.9);
    } catch {
      // Audio playback failed silently
    }
  }

  /**
   * Soft rising chime for a Werewolf dawn where nobody was eliminated
   */
  public playDawnSound() {
    if (!this.enabled) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const notes = [392, 523.25, 659.25];
      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        const startTime = ctx.currentTime + index * 0.09;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.14, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.3);
      });
    } catch {
      // Audio playback failed silently
    }
  }

  // Aliases for compatibility
  public playClick() {
    if (!this.playFile('ui-click.ogg', 0.45)) this.playPieceDropSound();
  }

  public playMove() {
    this.playPieceDropSound();
  }

  public playBidaPocket() {
    this.playBidaPocketSound();
  }

  public playTimerWarning() {
    this.playTimerTickSound();
  }

  public play(
    name: 'place' | 'forbidden' | 'click' | 'move' | 'win' | 'lose' | string,
  ) {
    if (!this.enabled) return;
    if (name === 'place' || name === 'move') {
      if (!this.playFile('word-correct.ogg', 0.5)) this.playPieceDropSound();
    } else if (name === 'forbidden') {
      if (!this.playFile('word-wrong.ogg', 0.5)) this.playLoseTone();
    } else if (name === 'lose') {
      this.playLoseTone();
    } else if (name === 'win') {
      this.playWinFanfare();
    } else if (name === 'check') {
      if (!this.playFile('word-submit.ogg', 0.5)) this.playClick();
    } else {
      this.playClick();
    }
  }
}

export const sounds = new SoundManager();
