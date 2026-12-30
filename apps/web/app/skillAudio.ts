// Each cue owns a gain node so a collision can cut a flight short without
// silencing an overlapping ability or the decay of the preceding impact.
export function createSkillAudio() {
  let context: AudioContext | undefined;
  let mix: ReturnType<typeof skillMix> | undefined;
  let opponentMix: typeof mix;
  let muted = false;
  function unlock() {
    if (muted || !window.AudioContext) return;
    if (!context) {
      context = new AudioContext({ latencyHint: 'interactive' });
      mix = skillMix(context);
    }
    if (context.state !== 'running') void context.resume().catch(() => {});
  }
  function volume() {
    if (!context) return;
    for (const channel of [mix, opponentMix])
      channel?.master.gain.setTargetAtTime(muted || document.hidden ? 0 : 1, context.currentTime, .012);
  }
  document.addEventListener('visibilitychange', volume);
  return {
    unlock,
    mute(value: boolean) {
      muted = value;
      if (!value) unlock();
      volume();
    },
    get sound() { return mix; },
    opponent: {
      get sound() {
        if (context && !opponentMix) {
          opponentMix = skillMix(context);
          volume();
        }
        return opponentMix;
      },
    },
    dispose() {
      document.removeEventListener('visibilitychange', volume);
      void context?.close();
    },
  };
}
export type SkillAudio = ReturnType<typeof createSkillAudio>;

export function skillMix(ctx: BaseAudioContext) {
  const master = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = .002;
  limiter.release.value = .14;
  limiter.connect(master).connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function cue(level = 1, pan = 0) {
    const start = ctx.currentTime;
    const bus = ctx.createGain();
    bus.gain.value = level;
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    bus.connect(stereo).connect(limiter);
    // Exponential pitch sweeps with separate attack and sustain envelopes.
    function layer(kind: OscillatorType | 'wind' | 'rumble', from: number, to: number,
      length: number, gain: number, attack = .003, hold = 0, delay = 0) {
      const at = start + delay;
      const amp = ctx.createGain();
      amp.connect(bus);
      amp.gain.setValueAtTime(0, at);
      amp.gain.linearRampToValueAtTime(gain, at + attack);
      amp.gain.setValueAtTime(gain, at + attack + hold);
      amp.gain.exponentialRampToValueAtTime(.0001, at + length);
      let frequency: AudioParam;
      if (kind === 'wind' || kind === 'rumble') {
        const filter = ctx.createBiquadFilter();
        filter.type = kind === 'wind' ? 'bandpass' : 'lowpass';
        filter.Q.value = kind === 'wind' ? .85 : 1;
        frequency = filter.frequency;
        const source = ctx.createBufferSource();
        source.buffer = noise;
        source.loop = true;
        source.connect(filter).connect(amp);
        source.start(at, Math.random() * 4);
        source.stop(at + length);
      } else {
        const osc = ctx.createOscillator();
        osc.type = kind;
        frequency = osc.frequency;
        osc.connect(amp);
        osc.start(at);
        osc.stop(at + length);
      }
      frequency.setValueAtTime(from, at);
      frequency.exponentialRampToValueAtTime(to, at + length);
    }
    function debris(count: number, span: number, delay: number) {
      for (let i = 0; i < count; i++) {
        const t = delay + span * (i + Math.random()) / count;
        const f = 240 + Math.random() * 720;
        layer('wind', f * 3, f, .095, .18, .002, 0, t);
        layer('triangle', f, f * .28, .085, .06, .001, 0, t);
      }
    }
    return { layer, debris, fade() {
      bus.gain.setTargetAtTime(0, ctx.currentTime, .012);
    } };
  }
  let beam: ReturnType<typeof cue> | undefined;
  let bomb: ReturnType<typeof cue> | undefined;
  return {
    master,
    laser(index: number, ai: boolean) {
      const { layer } = cue(ai ? .48 : .8, index % 2 ? .19 : -.19);
      const pitch = (ai ? .78 : 1) * (1 + index * .055 + Math.random() * .045);
      layer('triangle', 1830 * pitch, 95, .235, .2, .002, .029);
      layer('sine', 870 * pitch, 66, .18, .19, .001, .02);
      layer('wind', 5300, 760, .12, .22);
    },
    impact(ground: boolean, ai: boolean) {
      const { layer } = cue(ai ? .6 : .8);
      layer('rumble', 1600, 110, .27, .74, .002, .014);
      layer('sine', ground ? 112 : 230, 48, .24, .19);
      if (!ground) layer('wind', 3300, 630, .16, .27);
    },
    chargeBeam(seconds: number) {
      beam = cue();
      const rise = seconds - .07;
      beam.layer('wind', 170, 2700, seconds, .29, rise);
      beam.layer('triangle', 94, 540, seconds, .13, rise);
      beam.layer('sine', 189, 1120, seconds, .065, rise);
      beam.layer('rumble', 95, 380, seconds, .78, rise);
    },
    fireBeam(seconds: number) {
      beam?.fade();
      beam = cue();
      const { layer } = beam;
      layer('sine', 238, 42, .47, .34, .003, .036);
      layer('wind', 4200, 310, .54, .48, .004, .036);
      layer('rumble', 1100, 410, seconds, .64, .045, seconds - .24);
      layer('wind', 1750, 690, seconds, .16, .09, seconds - .28);
      for (const f of [83, 87]) layer('triangle', f, f * .82, seconds, .058, .1, seconds - .3);
    },
    beamHit(last: boolean) {
      const { layer, debris } = cue(last ? 1 : .68);
      layer('wind', 2900 + Math.random() * 600, 460, .32, .42);
      layer('sine', 168, 50, .34, .23, .002, .025);
      if (last) {
        layer('rumble', 2200, 130, .84, 1, .006, .06, .06);
        layer('sine', 106, 36, .77, .31, .007, .08, .06);
        debris(8, .38, .12);
      }
    },
    stopBeam() { beam?.fade(); beam = undefined; },
    gather(growth: number, hold: number, release: number) {
      bomb = cue();
      const { layer } = bomb;
      layer('wind', 120, 1250, hold + release, .31, hold);
      // Continuous ground vibration under the rising wind, fading into the throw.
      layer('rumble', 105, 175, hold + release, .95, .42, hold - .42);
      layer('sine', 48, 59, hold + release, .085, .55, hold - .55);
      layer('sine', 97, 119, hold + release, .036, hold);
      for (let t = 0; t < hold; t += .94) layer('wind', 830, 115, .72, .32, .08, 0, t);
      for (const f of [65, 68, 132]) layer('sine', f, f * 2.3, hold - growth + release, .066, hold - growth, 0, growth);
      layer('wind', 240, 3300, release, .33, release * .7, 0, hold);
    },
    throwBomb(flight: number) {
      bomb?.fade();
      bomb = cue();
      bomb.layer('triangle', 192, 45, .4, .22, .007, .035);
      bomb.layer('wind', 2900, 260, .46, .42, .008, .02);
      bomb.layer('rumble', 220, 1130, flight + .1, .96, flight);
      bomb.layer('wind', 380, 1850, flight + .1, .26, flight);
    },
    stopBomb() { bomb?.fade(); bomb = undefined; },
    explosion() {
      bomb?.fade();
      bomb = undefined;
      const { layer } = cue();
      layer('wind', 4800, 480, .52, .52, .002, .035);
      layer('sine', 165, 32, .86, .36, .004, .095);
      layer('rumble', 2400, 85, 1.36, 1.15, .005, .114);
      layer('rumble', 740, 110, 1.24, .97, .04, .085, .14);
      layer('sine', 73, 33, 1.2, .21, .03, .1, .11);
    },
  };
}
