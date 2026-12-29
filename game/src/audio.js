export function createAudio() {
  let ctx, master, glide, scrub;
  let enabled = true;

  function noise(buffer, frequency) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(master);
    source.start();
    return gain.gain;
  }

  function unlock() {
    if (!enabled || !window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      glide = noise(buffer, 440);
      scrub = noise(buffer, 3400);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(start, end, length, volume, delay = 0) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.frequency.setValueAtTime(start, now);
    oscillator.frequency.exponentialRampToValueAtTime(end, now + length);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    oscillator.connect(gain).connect(master);
    oscillator.start(now);
    oscillator.stop(now + length);
  }

  return {
    unlock,
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      if (enabled) unlock();
      if (ctx) master.gain.setTargetAtTime(enabled ? 0.55 : 0, ctx.currentTime, 0.01);
    },
    release() { tone(230, 64, 0.17, 0.26); },
    collision(speed) {
      const gain = Math.min(0.65, speed / 320);
      tone(940, 360, 0.055, gain);
      tone(240, 92, 0.13, gain * 0.65);
    },
    score() { tone(610, 910, 0.28, 0.28); },
    ice(speed, brush) {
      if (!ctx) return;
      glide.setTargetAtTime(Math.min(0.65, speed / 520), ctx.currentTime, 0.06);
      const stroke = 0.55 + 0.3 * Math.sin(ctx.currentTime * 38);
      scrub.setTargetAtTime(speed > 0 ? brush * stroke : 0, ctx.currentTime, 0.018);
    }
  };
}
