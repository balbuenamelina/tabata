const STORAGE_KEY = 'tabata-pro-config-v3';
const RING_RADIUS = 100;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const defaultConfig = {
  prepare: 10,
  cycles: 1,
  roundsPerCycle: 8,
  work: 20,
  rest: 10,
  cycleRest: 30,
  fontSizes: {
    time: 5,
    state: 2,
    progress: 1,
  },
  colors: {
    prepare: '#7aa2f7',
    work: '#33d17a',
    rest: '#f6d32d',
    cycleRest: '#ff7b72',
    done: '#7d8590',
  },
  sounds: {
    masterVolume: 0.8,
    transitionSound: 'beep',
    doneSound: 'fanfare',
    transitionVolume: 0.8,
    doneVolume: 1,
  },
};

const stateLabels = {
  ready: 'PREPARADO',
  prepare: 'PREPÁRATE',
  work: 'TRABAJO',
  rest: 'DESCANSO',
  cycleRest: 'PAUSA',
  done: 'COMPLETADO',
};

const els = {
  timerCard: document.getElementById('timer-card'),
  stateLabel: document.getElementById('state-label'),
  nextPhase: document.getElementById('next-phase'),
  timeDisplay: document.getElementById('time-display'),
  progressLabel: document.getElementById('progress-label'),
  totalTimeLabel: document.getElementById('total-time-label'),
  remainingTimeLabel: document.getElementById('remaining-time-label'),
  startPause: document.getElementById('start-pause'),
  skip: document.getElementById('skip'),
  reset: document.getElementById('reset'),
  toggleConfig: document.getElementById('toggle-config'),
  configPanel: document.getElementById('config-panel'),
  ringFill: document.getElementById('progress-ring-fill'),
  presets: [...document.querySelectorAll('[data-preset]')],
  inputs: {
    prepare: document.getElementById('prepare'),
    cycles: document.getElementById('cycles'),
    roundsPerCycle: document.getElementById('roundsPerCycle'),
    work: document.getElementById('work'),
    rest: document.getElementById('rest'),
    cycleRest: document.getElementById('cycleRest'),
    timeFontSize: document.getElementById('timeFontSize'),
    stateFontSize: document.getElementById('stateFontSize'),
    progressFontSize: document.getElementById('progressFontSize'),
    masterVolume: document.getElementById('masterVolume'),
    transitionSound: document.getElementById('transitionSound'),
    doneSound: document.getElementById('doneSound'),
    transitionVolume: document.getElementById('transitionVolume'),
    doneVolume: document.getElementById('doneVolume'),
    colorPrepare: document.getElementById('colorPrepare'),
    colorWork: document.getElementById('colorWork'),
    colorRest: document.getElementById('colorRest'),
    colorCycleRest: document.getElementById('colorCycleRest'),
    colorDone: document.getElementById('colorDone'),
  },
};

let config = loadConfig();
let session = createSession();
let timerId = null;
let audioContext = null;

els.ringFill.style.strokeDasharray = `${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`;

applyInputs();
applyColorTheme();
applyFontTheme();
render();

els.startPause.addEventListener('click', toggleStartPause);
els.skip.addEventListener('click', skipPhase);
els.reset.addEventListener('click', resetSession);
els.toggleConfig.addEventListener('click', toggleConfigPanel);

Object.values(els.inputs).forEach((input) => {
  input.addEventListener('change', updateConfigFromUI);
});

els.presets.forEach((button) => {
  button.addEventListener('click', () => applyPreset(button.dataset.preset));
});

function toggleStartPause() {
  if (session.phase === 'done') return;
  session.isRunning = !session.isRunning;

  if (session.isRunning && session.phase === 'ready') {
    session.phase = config.prepare > 0 ? 'prepare' : 'work';
    session.remaining = getPhaseDuration(session.phase);
    session.phaseDuration = session.remaining;
    playSound('transition');
  }

  if (session.isRunning) runTimer();
  render();
}

function skipPhase() {
  if (session.phase === 'done' || session.phase === 'ready') return;
  moveNextPhase();
  render();
}

function resetSession() {
  stopTimer();
  session = createSession();
  render();
}

function toggleConfigPanel() {
  const isHidden = els.configPanel.hasAttribute('hidden');
  if (isHidden) {
    els.configPanel.removeAttribute('hidden');
  } else {
    els.configPanel.setAttribute('hidden', '');
  }
  els.toggleConfig.setAttribute('aria-expanded', String(isHidden));
}

function applyPreset(preset) {
  const presets = {
    classic: { prepare: 10, cycles: 1, roundsPerCycle: 8, work: 20, rest: 10, cycleRest: 30 },
    fatburn: { prepare: 8, cycles: 2, roundsPerCycle: 10, work: 30, rest: 15, cycleRest: 40 },
    emom: { prepare: 5, cycles: 2, roundsPerCycle: 6, work: 40, rest: 20, cycleRest: 45 },
  };

  if (!presets[preset]) return;
  config = { ...config, ...presets[preset] };
  saveConfig();
  applyInputs();
  resetSession();
}

function updateConfigFromUI() {
  config = {
    prepare: parseNumber(els.inputs.prepare.value, 0),
    cycles: parseNumber(els.inputs.cycles.value, 1),
    roundsPerCycle: parseNumber(els.inputs.roundsPerCycle.value, 1),
    work: parseNumber(els.inputs.work.value, 1),
    rest: parseNumber(els.inputs.rest.value, 0),
    cycleRest: parseNumber(els.inputs.cycleRest.value, 0),
    fontSizes: {
      time: parseFloatSafe(els.inputs.timeFontSize.value, defaultConfig.fontSizes.time, 2.5),
      state: parseFloatSafe(els.inputs.stateFontSize.value, defaultConfig.fontSizes.state, 1),
      progress: parseFloatSafe(els.inputs.progressFontSize.value, defaultConfig.fontSizes.progress, 0.8),
    },
    sounds: {
      masterVolume: parseFloatSafe(els.inputs.masterVolume.value, defaultConfig.sounds.masterVolume, 0),
      transitionSound: sanitizeSoundType(els.inputs.transitionSound.value, defaultConfig.sounds.transitionSound),
      doneSound: sanitizeSoundType(els.inputs.doneSound.value, defaultConfig.sounds.doneSound),
      transitionVolume: parseFloatSafe(els.inputs.transitionVolume.value, defaultConfig.sounds.transitionVolume, 0),
      doneVolume: parseFloatSafe(els.inputs.doneVolume.value, defaultConfig.sounds.doneVolume, 0),
    },
    colors: {
      prepare: els.inputs.colorPrepare.value,
      work: els.inputs.colorWork.value,
      rest: els.inputs.colorRest.value,
      cycleRest: els.inputs.colorCycleRest.value,
      done: els.inputs.colorDone.value,
    },
  };

  saveConfig();
  applyColorTheme();
  applyFontTheme();
  resetSession();
}

function createSession() {
  return {
    phase: 'ready',
    isRunning: false,
    remaining: config.work,
    phaseDuration: config.work,
    cycle: 1,
    round: 1,
  };
}

function runTimer() {
  if (timerId) return;

  timerId = setInterval(() => {
    if (!session.isRunning) {
      stopTimer();
      return;
    }

    session.remaining -= 1;

    if (session.remaining <= 0) {
      moveNextPhase();
    }

    render();

    if (session.phase === 'done') {
      stopTimer();
    }
  }, 1000);
}

function moveNextPhase() {
  if (session.phase === 'prepare') {
    switchPhase('work');
    return;
  }

  if (session.phase === 'work') {
    if (config.rest > 0) {
      switchPhase('rest');
      return;
    }
    completeRound();
    return;
  }

  if (session.phase === 'rest') {
    completeRound();
    return;
  }

  if (session.phase === 'cycleRest') {
    session.round = 1;
    switchPhase('work');
  }
}

function completeRound() {
  if (session.round < config.roundsPerCycle) {
    session.round += 1;
    switchPhase('work');
    return;
  }

  if (session.cycle < config.cycles) {
    session.cycle += 1;
    if (config.cycleRest > 0) {
      switchPhase('cycleRest');
      return;
    }
    session.round = 1;
    switchPhase('work');
    return;
  }

  session.phase = 'done';
  session.remaining = 0;
  session.phaseDuration = 0;
  session.isRunning = false;
  playSound('done');
}

function switchPhase(phase) {
  session.phase = phase;
  session.remaining = getPhaseDuration(phase);
  session.phaseDuration = session.remaining;
  playSound('transition');
}

function getPhaseDuration(phase) {
  if (phase === 'prepare') return config.prepare;
  if (phase === 'work') return config.work;
  if (phase === 'rest') return config.rest;
  if (phase === 'cycleRest') return config.cycleRest;
  return 0;
}

function getTotalDuration() {
  const roundsTotal = config.cycles * config.roundsPerCycle;
  const workTotal = roundsTotal * config.work;
  const restPerCycle = config.rest * Math.max(0, config.roundsPerCycle - 1);
  const restTotal = config.cycles * restPerCycle;
  const cyclePauseTotal = Math.max(0, config.cycles - 1) * config.cycleRest;
  return config.prepare + workTotal + restTotal + cyclePauseTotal;
}

function getElapsedDuration() {
  if (session.phase === 'ready') return 0;
  if (session.phase === 'done') return getTotalDuration();

  let elapsed = config.prepare;
  if (session.phase === 'prepare') {
    elapsed = config.prepare - session.remaining;
    return Math.max(0, elapsed);
  }

  const completedCycles = Math.max(0, session.cycle - 1);
  const fullCycle = (config.work * config.roundsPerCycle) +
    (config.rest * Math.max(0, config.roundsPerCycle - 1));
  elapsed += completedCycles * fullCycle;
  elapsed += completedCycles * config.cycleRest;

  const completedRoundsInCurrentCycle = Math.max(0, session.round - 1);
  elapsed += completedRoundsInCurrentCycle * config.work;
  elapsed += completedRoundsInCurrentCycle * config.rest;

  if (session.phase === 'work') {
    elapsed += config.work - session.remaining;
  }

  if (session.phase === 'rest') {
    elapsed += config.work;
    elapsed += config.rest - session.remaining;
  }

  if (session.phase === 'cycleRest') {
    elapsed += config.work * config.roundsPerCycle;
    elapsed += config.rest * Math.max(0, config.roundsPerCycle - 1);
    elapsed += config.cycleRest - session.remaining;
  }

  return Math.min(getTotalDuration(), Math.max(0, elapsed));
}

function getNextPhaseLabel() {
  if (session.phase === 'ready') return 'Siguiente: Preparación';
  if (session.phase === 'prepare') return 'Siguiente: Trabajo';
  if (session.phase === 'work') {
    return config.rest > 0 ? 'Siguiente: Descanso' : 'Siguiente: Trabajo';
  }
  if (session.phase === 'rest') return 'Siguiente: Trabajo';
  if (session.phase === 'cycleRest') return 'Siguiente: Trabajo';
  return 'Entrenamiento finalizado';
}

function render() {
  const totalDuration = getTotalDuration();
  const elapsedDuration = getElapsedDuration();
  const remainingTotal = Math.max(0, totalDuration - elapsedDuration);

  els.timerCard.dataset.state = session.phase;
  els.stateLabel.textContent = stateLabels[session.phase] || stateLabels.ready;
  els.nextPhase.textContent = getNextPhaseLabel();

  const seconds = session.phase === 'done' ? 0 : session.remaining;
  els.timeDisplay.textContent = formatTime(seconds);

  if (session.phase === 'done') {
    els.progressLabel.textContent = `Listo ✅ ${config.cycles} ciclo(s) completados`;
  } else {
    els.progressLabel.textContent = `Ronda ${session.round} / ${config.roundsPerCycle} · Ciclo ${session.cycle} / ${config.cycles}`;
  }

  els.totalTimeLabel.textContent = `Duración total: ${formatTime(totalDuration)}`;
  els.remainingTimeLabel.textContent = `Tiempo restante: ${formatTime(remainingTotal)}`;

  const progress = session.phaseDuration > 0 ? session.remaining / session.phaseDuration : 0;
  const offset = RING_CIRCUMFERENCE - progress * RING_CIRCUMFERENCE;
  els.ringFill.style.strokeDashoffset = `${offset}`;

  if (session.phase === 'done') {
    els.startPause.textContent = 'Iniciar';
    els.startPause.disabled = true;
  } else {
    els.startPause.disabled = false;
    els.startPause.textContent = session.isRunning ? 'Pausar' : 'Iniciar';
  }
}

function applyInputs() {
  els.inputs.prepare.value = config.prepare;
  els.inputs.cycles.value = config.cycles;
  els.inputs.roundsPerCycle.value = config.roundsPerCycle;
  els.inputs.work.value = config.work;
  els.inputs.rest.value = config.rest;
  els.inputs.cycleRest.value = config.cycleRest;

  els.inputs.timeFontSize.value = config.fontSizes.time;
  els.inputs.stateFontSize.value = config.fontSizes.state;
  els.inputs.progressFontSize.value = config.fontSizes.progress;

  els.inputs.masterVolume.value = config.sounds.masterVolume;
  els.inputs.transitionSound.value = config.sounds.transitionSound;
  els.inputs.doneSound.value = config.sounds.doneSound;
  els.inputs.transitionVolume.value = config.sounds.transitionVolume;
  els.inputs.doneVolume.value = config.sounds.doneVolume;

  els.inputs.colorPrepare.value = config.colors.prepare;
  els.inputs.colorWork.value = config.colors.work;
  els.inputs.colorRest.value = config.colors.rest;
  els.inputs.colorCycleRest.value = config.colors.cycleRest;
  els.inputs.colorDone.value = config.colors.done;
}

function applyColorTheme() {
  document.documentElement.style.setProperty('--prepare', config.colors.prepare);
  document.documentElement.style.setProperty('--work', config.colors.work);
  document.documentElement.style.setProperty('--rest', config.colors.rest);
  document.documentElement.style.setProperty('--cycle-rest', config.colors.cycleRest);
  document.documentElement.style.setProperty('--done', config.colors.done);
}

function applyFontTheme() {
  document.documentElement.style.setProperty('--time-size', `${config.fontSizes.time}rem`);
  document.documentElement.style.setProperty('--state-size', `${config.fontSizes.state}rem`);
  document.documentElement.style.setProperty('--progress-size', `${config.fontSizes.progress}rem`);
}

function loadConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultConfig);
    const parsed = JSON.parse(raw);

    return {
      prepare: sanitizeZeroOrMore(parsed.prepare, defaultConfig.prepare),
      cycles: sanitizePositive(parsed.cycles, defaultConfig.cycles),
      roundsPerCycle: sanitizePositive(parsed.roundsPerCycle, defaultConfig.roundsPerCycle),
      work: sanitizePositive(parsed.work, defaultConfig.work),
      rest: sanitizeZeroOrMore(parsed.rest, defaultConfig.rest),
      cycleRest: sanitizeZeroOrMore(parsed.cycleRest, defaultConfig.cycleRest),
      fontSizes: {
        time: sanitizeRange(parsed?.fontSizes?.time, defaultConfig.fontSizes.time, 2.5, 7),
        state: sanitizeRange(parsed?.fontSizes?.state, defaultConfig.fontSizes.state, 1, 3.2),
        progress: sanitizeRange(parsed?.fontSizes?.progress, defaultConfig.fontSizes.progress, 0.8, 2),
      },
      sounds: {
        masterVolume: sanitizeRange(parsed?.sounds?.masterVolume, defaultConfig.sounds.masterVolume, 0, 1),
        transitionSound: sanitizeSoundType(parsed?.sounds?.transitionSound, defaultConfig.sounds.transitionSound),
        doneSound: sanitizeSoundType(parsed?.sounds?.doneSound, defaultConfig.sounds.doneSound),
        transitionVolume: sanitizeRange(parsed?.sounds?.transitionVolume, defaultConfig.sounds.transitionVolume, 0, 1),
        doneVolume: sanitizeRange(parsed?.sounds?.doneVolume, defaultConfig.sounds.doneVolume, 0, 1),
      },
      colors: {
        prepare: sanitizeColor(parsed?.colors?.prepare, defaultConfig.colors.prepare),
        work: sanitizeColor(parsed?.colors?.work, defaultConfig.colors.work),
        rest: sanitizeColor(parsed?.colors?.rest, defaultConfig.colors.rest),
        cycleRest: sanitizeColor(parsed?.colors?.cycleRest, defaultConfig.colors.cycleRest),
        done: sanitizeColor(parsed?.colors?.done, defaultConfig.colors.done),
      },
    };
  } catch {
    return structuredClone(defaultConfig);
  }
}

function saveConfig() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

function stopTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}

function playSound(kind) {
  const soundName = kind === 'done' ? config.sounds.doneSound : config.sounds.transitionSound;
  const volumeBase = kind === 'done' ? config.sounds.doneVolume : config.sounds.transitionVolume;
  const volume = Math.max(0, Math.min(1, volumeBase * config.sounds.masterVolume));
  if (volume <= 0) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  if (soundName === 'fanfare') {
    playTone(ctx, 523.25, 0.08, volume, 'triangle', 0);
    playTone(ctx, 659.25, 0.08, volume, 'triangle', 0.09);
    playTone(ctx, 783.99, 0.12, volume, 'triangle', 0.18);
    return;
  }

  const profiles = {
    beep: { freq: 880, duration: 0.08, type: 'sine' },
    bell: { freq: 660, duration: 0.2, type: 'triangle' },
    click: { freq: 220, duration: 0.04, type: 'square' },
    digital: { freq: 1200, duration: 0.06, type: 'sawtooth' },
  };

  const profile = profiles[soundName] || profiles.beep;
  playTone(ctx, profile.freq, profile.duration, volume, profile.type, 0);
}

function getAudioContext() {
  try {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    return audioContext;
  } catch {
    return null;
  }
}

function playTone(ctx, frequency, duration, volume, type, delaySeconds) {
  const now = ctx.currentTime + delaySeconds;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60).toString().padStart(2, '0');
  const seconds = (safe % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function parseNumber(value, min) {
  const number = Number.parseInt(value, 10);
  if (Number.isNaN(number)) return min;
  return Math.max(min, number);
}

function parseFloatSafe(value, fallback, min) {
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) return fallback;
  return Math.max(min, number);
}

function sanitizePositive(value, fallback) {
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

function sanitizeZeroOrMore(value, fallback) {
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

function sanitizeRange(value, fallback, min, max) {
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function sanitizeColor(value, fallback) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function sanitizeSoundType(value, fallback) {
  const allowed = ['beep', 'bell', 'click', 'digital', 'fanfare'];
  return allowed.includes(value) ? value : fallback;
}
