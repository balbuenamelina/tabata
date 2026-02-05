const STORAGE_KEY = 'tabata-simple-config-v1';

const defaultConfig = {
  cycles: 1,
  roundsPerCycle: 8,
  work: 20,
  rest: 10,
  cycleRest: 30,
  colors: {
    work: '#23c55e',
    rest: '#facc15',
    cycleRest: '#ef4444',
    done: '#9ca3af',
  },
};

const stateLabels = {
  ready: 'LISTO',
  work: 'TRABAJO',
  rest: 'DESCANSO',
  cycleRest: 'PAUSA',
  done: 'TERMINADO',
};

const els = {
  timerCard: document.getElementById('timer-card'),
  stateLabel: document.getElementById('state-label'),
  timeDisplay: document.getElementById('time-display'),
  progressLabel: document.getElementById('progress-label'),
  startPause: document.getElementById('start-pause'),
  reset: document.getElementById('reset'),
  toggleConfig: document.getElementById('toggle-config'),
  configPanel: document.getElementById('config-panel'),
  downloadConfig: document.getElementById('download-config'),
  inputs: {
    cycles: document.getElementById('cycles'),
    roundsPerCycle: document.getElementById('roundsPerCycle'),
    work: document.getElementById('work'),
    rest: document.getElementById('rest'),
    cycleRest: document.getElementById('cycleRest'),
    colorWork: document.getElementById('colorWork'),
    colorRest: document.getElementById('colorRest'),
    colorCycleRest: document.getElementById('colorCycleRest'),
    colorDone: document.getElementById('colorDone'),
  },
};

let config = loadConfig();
let session = createSession();
let timerId = null;

applyInputs();
applyColorTheme();
render();

els.startPause.addEventListener('click', () => {
  if (session.phase === 'done') {
    return;
  }
  session.isRunning = !session.isRunning;
  if (session.isRunning) {
    runTimer();
  }
  render();
});

els.downloadConfig.addEventListener('click', downloadConfigFile);

els.reset.addEventListener('click', () => {
  stopTimer();
  session = createSession();
  render();
});

els.toggleConfig.addEventListener('click', () => {
  const isHidden = els.configPanel.hasAttribute('hidden');
  if (isHidden) {
    els.configPanel.removeAttribute('hidden');
  } else {
    els.configPanel.setAttribute('hidden', '');
  }
  els.toggleConfig.setAttribute('aria-expanded', String(isHidden));
});

Object.values(els.inputs).forEach((input) => {
  input.addEventListener('change', updateConfigFromUI);
});

function updateConfigFromUI() {
  config = {
    cycles: parseNumber(els.inputs.cycles.value, 1),
    roundsPerCycle: parseNumber(els.inputs.roundsPerCycle.value, 1),
    work: parseNumber(els.inputs.work.value, 1),
    rest: parseNumber(els.inputs.rest.value, 0),
    cycleRest: parseNumber(els.inputs.cycleRest.value, 0),
    colors: {
      work: els.inputs.colorWork.value,
      rest: els.inputs.colorRest.value,
      cycleRest: els.inputs.colorCycleRest.value,
      done: els.inputs.colorDone.value,
    },
  };

  saveConfig();
  applyColorTheme();
  stopTimer();
  session = createSession();
  render();
}

function createSession() {
  return {
    phase: 'ready',
    isRunning: false,
    remaining: config.work,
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

    session.phase = session.phase === 'ready' ? 'work' : session.phase;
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
  if (session.phase === 'work') {
    if (config.rest > 0) {
      session.phase = 'rest';
      session.remaining = config.rest;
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
    session.phase = 'work';
    session.round = 1;
    session.remaining = config.work;
    return;
  }

  if (session.phase === 'ready') {
    session.phase = 'work';
    session.remaining = config.work;
  }
}

function completeRound() {
  if (session.round < config.roundsPerCycle) {
    session.round += 1;
    session.phase = 'work';
    session.remaining = config.work;
    return;
  }

  if (session.cycle < config.cycles) {
    session.cycle += 1;
    if (config.cycleRest > 0) {
      session.phase = 'cycleRest';
      session.remaining = config.cycleRest;
      return;
    }
    session.phase = 'work';
    session.round = 1;
    session.remaining = config.work;
    return;
  }

  session.phase = 'done';
  session.isRunning = false;
  session.remaining = 0;
}

function render() {
  const displayState = session.phase;
  els.timerCard.dataset.state = displayState;
  els.stateLabel.textContent = stateLabels[displayState] || stateLabels.ready;

  const seconds = session.phase === 'done' ? 0 : session.remaining;
  els.timeDisplay.textContent = formatTime(seconds);

  if (session.phase === 'done') {
    els.progressLabel.textContent = `Completado · ${config.cycles} ciclo(s)`;
  } else {
    els.progressLabel.textContent = `Ronda ${session.round} de ${config.roundsPerCycle} · Ciclo ${session.cycle} de ${config.cycles}`;
  }

  if (session.phase === 'done') {
    els.startPause.textContent = 'Iniciar';
    els.startPause.disabled = true;
  } else {
    els.startPause.disabled = false;
    els.startPause.textContent = session.isRunning ? 'Pausar' : 'Iniciar';
  }
}

function applyInputs() {
  els.inputs.cycles.value = config.cycles;
  els.inputs.roundsPerCycle.value = config.roundsPerCycle;
  els.inputs.work.value = config.work;
  els.inputs.rest.value = config.rest;
  els.inputs.cycleRest.value = config.cycleRest;
  els.inputs.colorWork.value = config.colors.work;
  els.inputs.colorRest.value = config.colors.rest;
  els.inputs.colorCycleRest.value = config.colors.cycleRest;
  els.inputs.colorDone.value = config.colors.done;
}

function applyColorTheme() {
  document.documentElement.style.setProperty('--work', config.colors.work);
  document.documentElement.style.setProperty('--rest', config.colors.rest);
  document.documentElement.style.setProperty('--cycle-rest', config.colors.cycleRest);
  document.documentElement.style.setProperty('--done', config.colors.done);
}

function loadConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultConfig);
    const parsed = JSON.parse(raw);
    return {
      cycles: sanitizePositive(parsed.cycles, defaultConfig.cycles),
      roundsPerCycle: sanitizePositive(parsed.roundsPerCycle, defaultConfig.roundsPerCycle),
      work: sanitizePositive(parsed.work, defaultConfig.work),
      rest: sanitizeZeroOrMore(parsed.rest, defaultConfig.rest),
      cycleRest: sanitizeZeroOrMore(parsed.cycleRest, defaultConfig.cycleRest),
      colors: {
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

function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (safe % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function parseNumber(value, min) {
  const number = Number.parseInt(value, 10);
  if (Number.isNaN(number)) return min;
  return Math.max(min, number);
}

function sanitizePositive(value, fallback) {
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

function sanitizeZeroOrMore(value, fallback) {
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

function sanitizeColor(value, fallback) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}


function downloadConfigFile() {
  const payload = {
    app: 'TABATA RAUL DANA',
    exportedAt: new Date().toISOString(),
    config,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tabata-raul-dana-config.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
