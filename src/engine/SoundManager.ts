const scales = {
  pick: [510, 800],
  drop: [340],
  clear: [523, 659, 784, 1047],
  shuffle: [170, 240, 170, 280, 320],
  tool: [600, 920],
  tick: [1080],
  won: [523, 659, 784, 1047, 1318, 1568],
  lost: [392, 330, 247, 196],
};
class SoundManager {
  private ctx?: AudioContext;
  enabled = true;
  unlock() {
    if (!this.enabled || !window.AudioContext) return;
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === "suspended")
        void this.ctx.resume().catch(() => {});
    } catch {
      /* optional */
    }
  }
  stop() {
    void this.ctx?.close().catch(() => {});
    this.ctx = undefined;
  }
  honk(type: number, combo = 0) {
    const c = this.ctx;
    if (!this.enabled || !c || c.state === "closed") return;
    const pitch = 0.95 + (type % 6) * 0.025 + Math.min(combo, 6) * 0.04;
    for (let i = 0; i < (combo ? 2 : 1); i++) {
      const start = c.currentTime + i * 0.115;
      const end = start + (combo ? 0.14 : 0.21);
      const voice = c.createOscillator(),
        nasal = c.createBiquadFilter(),
        gain = c.createGain(),
        vibrato = c.createOscillator(),
        depth = c.createGain();
      voice.type = "sawtooth";
      const hz = (combo ? 345 + 72 * i : 285) * pitch;
      voice.frequency.setValueAtTime(hz * 0.76, start);
      voice.frequency.exponentialRampToValueAtTime(hz * 1.19, start + 0.04);
      voice.frequency.exponentialRampToValueAtTime(
        hz * (combo ? 1.34 : 0.78),
        end,
      );
      vibrato.frequency.value = 26;
      depth.gain.value = 11;
      vibrato.connect(depth).connect(voice.frequency);
      nasal.type = "bandpass";
      nasal.Q.value = 4;
      nasal.frequency.setValueAtTime(740, start);
      nasal.frequency.linearRampToValueAtTime(1380, start + 0.05);
      nasal.frequency.linearRampToValueAtTime(combo ? 1290 : 820, end);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.012);
      gain.gain.linearRampToValueAtTime(0.16, end - 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, end);
      voice.connect(nasal).connect(gain).connect(c.destination);
      for (const osc of [voice, vibrato]) {
        osc.start(start);
        osc.stop(end);
      }
    }
  }
  play(name: keyof typeof scales, combo = 1) {
    const c = this.ctx;
    if (!this.enabled || !c || c.state !== "running") return;
    scales[name].forEach((f, i) => {
      const osc = c.createOscillator(),
        gain = c.createGain(),
        start =
          c.currentTime + i * (name === "won" || name === "lost" ? 0.13 : 0.05);
      osc.type = name === "shuffle" ? "triangle" : "sine";
      osc.frequency.value = f * 2 ** (Math.min(combo - 1, 7) / 12);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.095, start + 0.009);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        start + (name === "tick" ? 0.08 : 0.23),
      );
      osc.connect(gain).connect(c.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }
}
export const sound = new SoundManager();
