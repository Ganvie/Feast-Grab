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
