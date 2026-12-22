(() => {
  'use strict';

  const STORAGE_KEY = 'jpc_doorprize_roulette_state_v1';

  const PALETTES = {
    'coral-shades': ['#ff8b8f', '#ff7b80', '#ff9b9e', '#ff8085'],
    'crimson-gold': ['#e11d48', '#fbbf24', '#be123c', '#fde68a'],
    'ruby-white': ['#d92638', '#ffe4e6', '#be123c', '#fff1f2'],
    'multicolor-red': ['#ff5a5f', '#fb7185', '#f43f5e', '#fda4af', '#e11d48'],
  };

  const DEFAULT_NAMES = [
    'Andi Pratama',
    'Budi Santoso',
    'Citra Dewi',
    'Dimas Saputra',
    'Eka Putri',
    'Fajar Nugroho',
    'Gita Permata',
    'Hendra Wijaya',
    'Indah Sari',
    'Joko Susilo',
    'Kartika Sari',
    'Lukman Hakim',
  ];

  const DEFAULT_STATE = {
    participants: [...DEFAULT_NAMES],
    drawn: [],
    currentWinner: null,
    currentWinners: [],
    previousWinner: null,
    previousWinners: [],
    activeConfigCode: null,
    settings: {
      duringSpinSound: 'ticker',
      duringSpinVolume: 50,
      spinDuration: 6,
      postSpinSound: 'cheer_applause',
      postSpinVolume: 50,
      speakWinner: false,
      winnerEffects: true,
      showWinnerPopup: true,
      animatePopup: true,
      effectType: 'both',
      popupTitle: 'Result:',
      autoRemoveWinner: true,
      showRemoveOption: true,
      themePreset: 'theme-jpc-crimson',
      standbyTitle: 'Ruang Tunggu...',
      wheelMode: 'auto',
      wheelPalette: 'coral-shades',
      wheelFontScale: 100,
    },
  };

  let state = loadLocalState();
  let currentAngle = 0;
  let drumPosition = 0;
  let isSpinning = false;
  let autoRemoveTimer = null;
  let multiNextSpinTimer = null;
  let revealTimers = [];
  let pendingWinners = [];
  let multiSpinSession = null;
  let lastTickSlice = -1;

  // ==================== DOM REFERENCES ====================
  const el = {
    standbyView: document.getElementById('standbyView'),
    rouletteView: document.getElementById('rouletteView'),
    curtainOverlay: document.getElementById('curtainOverlay'),
    standbyBgMarquee: document.getElementById('standbyBgMarquee'),
    standbyTitleDisplay: document.getElementById('standbyTitleDisplay'),
    standbyCountBadge: document.getElementById('standbyCountBadge'),
    startRoulettePageBtn: document.getElementById('startRoulettePageBtn'),
    standbySettingsBtn: document.getElementById('standbySettingsBtn'),
    standbyRestoreBtn: document.getElementById('standbyRestoreBtn'),
    standbyFullscreenBtn: document.getElementById('standbyFullscreenBtn'),

    backToStandbyBtn: document.getElementById('backToStandbyBtn'),
    rouletteLogsBtn: document.getElementById('rouletteLogsBtn'),
    rouletteFullscreenBtn: document.getElementById('rouletteFullscreenBtn'),
    rouletteSettingsBtn: document.getElementById('rouletteSettingsBtn'),
    winnerStatusLabel: document.getElementById('winnerStatusLabel'),
    currentWinnerDisplay: document.getElementById('currentWinnerDisplay'),
    liveMultiWinnersList: document.getElementById('liveMultiWinnersList'),
    previousWinnerDisplay: document.getElementById('previousWinnerDisplay'),
    previousWinnerList: document.getElementById('previousWinnerList'),
    spinBtn: document.getElementById('spinBtn'),
    multiSpinBtns: document.querySelectorAll('.multi-spin-btn'),
    resetPoolQuickBtn: document.getElementById('resetPoolQuickBtn'),
    ratioCounterDisplay: document.getElementById('ratioCounterDisplay'),
    drawnCountDisplay: document.getElementById('drawnCountDisplay'),
    remainingCountDisplay: document.getElementById('remainingCountDisplay'),
    wheelCanvas: document.getElementById('wheelCanvas'),

    winnerModal: document.getElementById('winnerModal'),
    winnerPopupCard: document.querySelector('.winner-popup-card'),
    winnerPopupTitle: document.getElementById('winnerPopupTitle'),
    winnerPopupName: document.getElementById('winnerPopupName'),
    winnerMultiList: document.getElementById('winnerMultiList'),
    winnerAutoRemoveNote: document.getElementById('winnerAutoRemoveNote'),
    removeWinnerManualBtn: document.getElementById('removeWinnerManualBtn'),
    closeWinnerModalBtn: document.getElementById('closeWinnerModalBtn'),

    settingsModal: document.getElementById('settingsModal'),
    closeSettingsXBtn: document.getElementById('closeSettingsXBtn'),
    cancelSettingsBtn: document.getElementById('cancelSettingsBtn'),
    applySettingsBtn: document.getElementById('applySettingsBtn'),
    quickPageDesignBtn: document.getElementById('quickPageDesignBtn'),
    tabBtns: document.querySelectorAll('.tab-btn'),
    tabPanels: document.querySelectorAll('.tab-panel'),

    namesTextarea: document.getElementById('namesTextarea'),
    inputActiveCount: document.getElementById('inputActiveCount'),
    inputDrawnCount: document.getElementById('inputDrawnCount'),
    drawnListCount: document.getElementById('drawnListCount'),
    drawnChipsContainer: document.getElementById('drawnChipsContainer'),
    dedupeNamesBtn: document.getElementById('dedupeNamesBtn'),
    shuffleNamesBtn: document.getElementById('shuffleNamesBtn'),
    sampleNamesBtn: document.getElementById('sampleNamesBtn'),
    resetDrawnBtn: document.getElementById('resetDrawnBtn'),
    clearNamesBtn: document.getElementById('clearNamesBtn'),

    duringSpinSoundSelect: document.getElementById('duringSpinSoundSelect'),
    duringSpinVolumeRange: document.getElementById('duringSpinVolumeRange'),
    duringSpinVolumeVal: document.getElementById('duringSpinVolumeVal'),
    playDuringSoundBtn: document.getElementById('playDuringSoundBtn'),
    stopSoundBtn1: document.getElementById('stopSoundBtn1'),
    spinDurationRange: document.getElementById('spinDurationRange'),
    spinDurationVal: document.getElementById('spinDurationVal'),

    postSpinSoundSelect: document.getElementById('postSpinSoundSelect'),
    postSpinVolumeRange: document.getElementById('postSpinVolumeRange'),
    postSpinVolumeVal: document.getElementById('postSpinVolumeVal'),
    playPostSoundBtn: document.getElementById('playPostSoundBtn'),
    stopSoundBtn2: document.getElementById('stopSoundBtn2'),
    speakWinnerCheck: document.getElementById('speakWinnerCheck'),
    winnerEffectsCheck: document.getElementById('winnerEffectsCheck'),
    winnerEffectsGroup: document.getElementById('winnerEffectsGroup'),
    showWinnerPopupCheck: document.getElementById('showWinnerPopupCheck'),
    animatePopupCheck: document.getElementById('animatePopupCheck'),
    effectTypeSelect: document.getElementById('effectTypeSelect'),
    popupTitleInput: document.getElementById('popupTitleInput'),
    autoRemoveWinnerCheck: document.getElementById('autoRemoveWinnerCheck'),
    showRemoveOptionCheck: document.getElementById('showRemoveOptionCheck'),

    themePresetSelect: document.getElementById('themePresetSelect'),
    standbyTitleInput: document.getElementById('standbyTitleInput'),
    wheelModeSelect: document.getElementById('wheelModeSelect'),
    wheelPaletteSelect: document.getElementById('wheelPaletteSelect'),
    wheelFontScaleRange: document.getElementById('wheelFontScaleRange'),
    wheelFontScaleVal: document.getElementById('wheelFontScaleVal'),
    wheelStage: document.querySelector('.wheel-stage'),

    configNameInput: document.getElementById('configNameInput'),
    saveConfigBtn: document.getElementById('saveConfigBtn'),
    generatedCodeBanner: document.getElementById('generatedCodeBanner'),
    generatedCodeText: document.getElementById('generatedCodeText'),
    copyGeneratedCodeBtn: document.getElementById('copyGeneratedCodeBtn'),
    restoreCodeInput: document.getElementById('restoreCodeInput'),
    restoreCodeBtn: document.getElementById('restoreCodeBtn'),
    restoreStatusMsg: document.getElementById('restoreStatusMsg'),
    refreshConfigsBtn: document.getElementById('refreshConfigsBtn'),
    recentConfigsList: document.getElementById('recentConfigsList'),
    refreshLogsBtn: document.getElementById('refreshLogsBtn'),
    downloadLogsBtn: document.getElementById('downloadLogsBtn'),
    clearLogsBtn: document.getElementById('clearLogsBtn'),
    logsListContainer: document.getElementById('logsListContainer'),

    toastContainer: document.getElementById('toastContainer'),
  };

  // ==================== STATE PERSISTENCE ====================
  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        settings: {
          ...DEFAULT_STATE.settings,
          ...(parsed.settings || {}),
        },
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveLocalState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }

  function parseNamesFromText(text) {
    return text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }

  function showToast(message, isSuccess = false) {
    const toast = document.createElement('div');
    toast.className = `toast${isSuccess ? ' success' : ''}`;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3000);
  }

  async function apiGet(action, params = {}) {
    const qs = new URLSearchParams({ action, ...params });
    const res = await fetch(`api.php?${qs.toString()}`);
    return res.json();
  }

  async function apiPost(action, body = {}) {
    const res = await fetch(`api.php?action=${encodeURIComponent(action)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json();
  }

  async function recordLog(type, extra = {}) {
    const total = state.participants.length + state.drawn.length;
    try {
      await apiPost('add_log', {
        type,
        drawn_count: state.drawn.length,
        remaining_count: state.participants.length,
        total_count: total,
        config_code: state.activeConfigCode,
        ...extra,
      });
    } catch {
      // Non-blocking if offline
    }
  }

  // ==================== VIEW NAVIGATION ====================
  let curtainTimer = null;
  let curtainCelebrationTimer = null;

  function clearCurtainTimers() {
    if (curtainTimer) {
      clearTimeout(curtainTimer);
      curtainTimer = null;
    }
    if (curtainCelebrationTimer) {
      clearTimeout(curtainCelebrationTimer);
      curtainCelebrationTimer = null;
    }
  }

  function resetRouletteDisplayState() {
    clearRevealTimers();
    clearMultiSpinSession();
    FireworksEngine.stop();
    state.currentWinner = null;
    state.currentWinners = [];
    state.previousWinner = null;
    state.previousWinners = [];
    pendingWinners = [];
    saveLocalState();
    renderLiveMultiWinners([]);
    updateCountersAndLabels();
  }

  function switchView(target, withCurtain = false) {
    clearCurtainTimers();

    if (target === 'roulette') {
      resetRouletteDisplayState();

      if (withCurtain && el.curtainOverlay) {
        RouletteAudio.unlock();
        el.curtainOverlay.classList.remove('hidden', 'opening', 'visible');
        // Force reflow so initial closed state applies before fading/opening
        void el.curtainOverlay.offsetWidth;
        el.curtainOverlay.classList.add('visible');

        curtainTimer = setTimeout(() => {
          el.standbyView.classList.remove('active');
          el.rouletteView.classList.add('active');
          drawWheel();
          el.curtainOverlay.classList.add('opening');
          RouletteAudio.playGrandOpening(Math.max(40, Number(state.settings.postSpinVolume) || 65));

          curtainTimer = setTimeout(() => {
            el.curtainOverlay.classList.add('hidden');
            el.curtainOverlay.classList.remove('visible', 'opening');
            curtainTimer = null;

            FireworksEngine.celebrate('both');
            curtainCelebrationTimer = setTimeout(() => {
              curtainCelebrationTimer = null;
              if (!isSpinning && el.winnerModal.classList.contains('hidden')) {
                FireworksEngine.stop();
              }
            }, 3000);
          }, 780);
        }, 180);
        return;
      }

      el.standbyView.classList.remove('active');
      el.rouletteView.classList.add('active');
      drawWheel();
    } else {
      FireworksEngine.stop();
      el.rouletteView.classList.remove('active');
      el.standbyView.classList.add('active');
      renderStandbyBackground();
    }
  }

  // ==================== STANDBY BACKGROUND ====================
  function shuffleCopy(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function renderStandbyBackground() {
    const allNames = [...state.participants, ...state.drawn];
    const sourceList = allNames.length > 0 ? allNames : ['NAMA RUNNING'];
    const rowCount = 34;
    el.standbyBgMarquee.innerHTML = '';

    for (let r = 0; r < rowCount; r++) {
      const row = document.createElement('div');
      row.className = `marquee-row${r % 2 === 1 ? ' reverse' : ''}`;

      const randomized = shuffleCopy(sourceList);
      const items = [];
      const minItems = Math.max(randomized.length * 2, 24);
      for (let i = 0; i < minItems; i++) {
        items.push(randomized[i % randomized.length]);
      }
      // Duplicate once for seamless CSS marquee loop
      const doubled = [...items, ...items];
      doubled.forEach((name) => {
        const span = document.createElement('span');
        span.textContent = name;
        row.appendChild(span);
      });

      el.standbyBgMarquee.appendChild(row);
    }

    el.standbyTitleDisplay.textContent = state.settings.standbyTitle || 'Ruang Tunggu...';
    el.standbyCountBadge.textContent = `${state.participants.length} Peserta Siap Diundi`;
  }

  // ==================== THEME & UI SYNC ====================
  function applyTheme() {
    document.body.className = state.settings.themePreset || 'theme-jpc-crimson';
  }

  function updateCountersAndLabels() {
    const remaining = state.participants.length;
    const drawn = state.drawn.length;
    const total = remaining + drawn;

    el.ratioCounterDisplay.textContent = `${drawn}/${total}`;
    el.drawnCountDisplay.textContent = String(drawn);
    el.remainingCountDisplay.textContent = String(remaining);
    el.standbyCountBadge.textContent = `${remaining} Peserta Siap Diundi`;

    const isMultiWinner = Array.isArray(state.currentWinners) && state.currentWinners.length > 1;
    el.currentWinnerDisplay.classList.toggle('hidden', isMultiWinner || Boolean(multiSpinSession));
    el.currentWinnerDisplay.textContent = isMultiWinner ? '' : (state.currentWinner || '—');
    if (isMultiWinner && !multiSpinSession) {
      renderLiveMultiWinners(state.currentWinners);
    }

    const rawPrev = (Array.isArray(state.previousWinners) && state.previousWinners.length > 0)
      ? state.previousWinners
      : (state.previousWinner ? [state.previousWinner] : []);
    const prevList = rawPrev.flatMap((item) =>
      String(item).includes(' • ')
        ? String(item).split(' • ').map((s) => s.trim()).filter(Boolean)
        : [String(item)]
    );

    if (prevList.length > 1) {
      el.previousWinnerDisplay.classList.add('hidden');
      el.previousWinnerList.classList.remove('hidden');
      el.previousWinnerList.innerHTML = '';
      prevList.forEach((name) => {
        const li = document.createElement('li');
        li.textContent = name;
        el.previousWinnerList.appendChild(li);
      });
    } else {
      el.previousWinnerList.classList.add('hidden');
      el.previousWinnerList.innerHTML = '';
      el.previousWinnerDisplay.classList.remove('hidden');
      el.previousWinnerDisplay.textContent = prevList[0] || '—';
    }

    if (state.currentWinner || isMultiWinner) {
      el.winnerStatusLabel.textContent = isMultiWinner
        ? `We have ${state.currentWinners.length} winners!`
        : 'We have a winner!';
    } else if (remaining === 0) {
      el.winnerStatusLabel.textContent = 'Semua nama sudah diundi!';
    } else {
      el.winnerStatusLabel.textContent = 'Siap Mengundi!';
    }

    el.spinBtn.disabled = isSpinning || remaining === 0;
    el.multiSpinBtns.forEach((btn) => {
      const needed = Number(btn.dataset.count) || 2;
      btn.disabled = isSpinning || remaining < needed;
    });
    el.resetPoolQuickBtn.classList.toggle('hidden', !(remaining === 0 && drawn > 0));
  }

  // ==================== ROULETTE WHEEL / DRUM DRAWING ====================
  function getEffectiveMode() {
    const mode = state.settings.wheelMode || 'auto';
    if (mode === 'drum') return 'drum';
    if (mode === 'wheel') return 'wheel';
    return state.participants.length > 40 ? 'drum' : 'wheel';
  }

  function drawWheel() {
    const canvas = el.wheelCanvas;
    if (!canvas) return;
    const mode = getEffectiveMode();
    if (el.wheelStage) {
      el.wheelStage.classList.toggle('drum-mode', mode === 'drum');
    }

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const displayW = Math.max(rect.width || 800, 280);
    const displayH = Math.max(rect.height || 800, 280);

    if (canvas.width !== Math.round(displayW * dpr) || canvas.height !== Math.round(displayH * dpr)) {
      canvas.width = Math.round(displayW * dpr);
      canvas.height = Math.round(displayH * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, displayW, displayH);

    if (mode === 'drum') {
      drawDrum(ctx, displayW, displayH);
      ctx.restore();
      return;
    }

    const displaySize = Math.min(displayW, displayH);
    const cx = displaySize / 2;
    const cy = displaySize / 2;
    const radius = displaySize / 2 - 12;
    const items = state.participants;

    if (items.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe4e6';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#111827';
      ctx.stroke();

      ctx.fillStyle = '#9f1239';
      ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Daftar Kosong / Selesai', cx, cy);
      ctx.restore();
      return;
    }

    const palette = PALETTES[state.settings.wheelPalette] || PALETTES['coral-shades'];
    const sliceAngle = (Math.PI * 2) / items.length;
    const activeIndex = getSliceIndexAtPointer(currentAngle, items.length);
    const fontScale = (state.settings.wheelFontScale || 100) / 100;

    // Base font size scales down gracefully with more participants
    const baseFontSize = Math.max(9, Math.min(28, (320 / Math.max(items.length, 6)) * 1.45)) * fontScale;
    const skipStroke = items.length > 140;

    for (let i = 0; i < items.length; i++) {
      const start = currentAngle + i * sliceAngle;
      const end = start + sliceAngle;
      const fill = palette[i % palette.length];

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();

      if (!skipStroke) {
        ctx.lineWidth = items.length > 60 ? 0.75 : 1.8;
        ctx.strokeStyle = '#111827';
        ctx.stroke();
      }

      // Radial label (always upright; left half flips 180deg so pointer text is readable)
      const midAngle = start + sliceAngle / 2;
      const isLeftHalf = Math.cos(midAngle) < 0;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(isLeftHalf ? midAngle + Math.PI : midAngle);

      const isPointerSlice = i === activeIndex;
      const isDarkSlice = fill === '#e11d48' || fill === '#be123c' || fill === '#d92638';
      ctx.fillStyle = isPointerSlice
        ? (isDarkSlice ? '#ffffff' : '#111827')
        : (isDarkSlice ? 'rgba(255,255,255,0.72)' : 'rgba(17,24,39,0.45)');

      ctx.font = `800 ${baseFontSize.toFixed(1)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = isLeftHalf ? 'left' : 'right';
      ctx.textBaseline = 'middle';

      let label = items[i];
      const maxTextWidth = radius * 0.68;
      if (ctx.measureText(label).width > maxTextWidth) {
        while (label.length > 2 && ctx.measureText(`${label}…`).width > maxTextWidth) {
          label = label.slice(0, -1);
        }
        label = `${label}…`;
      }

      ctx.fillText(label, isLeftHalf ? -radius + 22 : radius - 22, 0);
      ctx.restore();
    }

    // Outer crisp ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(17, 24, 39, 0.25)';
    ctx.stroke();

    // Center hub
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#111827';
    ctx.stroke();

    ctx.restore();
  }

  function drawCurvedSlotPath(ctx, x, y, w, h, rTL, rBL) {
    ctx.beginPath();
    ctx.moveTo(x + rTL, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + rBL, y + h);
    if (rBL > 0) {
      ctx.quadraticCurveTo(x, y + h, x, y + h - rBL);
    } else {
      ctx.lineTo(x, y + h);
    }
    ctx.lineTo(x, y + rTL);
    if (rTL > 0) {
      ctx.quadraticCurveTo(x, y, x + rTL, y);
    } else {
      ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawDrum(ctx, width, height) {
    const items = state.participants;
    if (items.length === 0) {
      ctx.fillStyle = '#ffe4e6';
      ctx.fillRect(36, height / 2 - 44, width - 36, 88);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2;
      ctx.strokeRect(36, height / 2 - 44, width - 36, 88);
      ctx.fillStyle = '#9f1239';
      ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Daftar Kosong / Selesai', width / 2 + 18, height / 2);
      return;
    }

    const visibleSlots = 9;
    const rowHeight = height / visibleSlots;
    const centerY = height / 2;
    const baseIndex = Math.round(drumPosition);
    const frac = drumPosition - baseIndex;
    const palette = PALETTES[state.settings.wheelPalette] || PALETTES['coral-shades'];
    const fontScale = (state.settings.wheelFontScale || 100) / 100;
    const fontSize = Math.max(13, Math.min(24, rowHeight * 0.34)) * fontScale;
    const circleRadius = Math.max(height * 0.56, 320);
    const cornerR = Math.min(rowHeight * 0.44, 34);

    for (let k = -6; k <= 6; k++) {
      const slotPos = k - frac;
      const slotCenterY = centerY + slotPos * rowHeight;
      const yTop = slotCenterY - rowHeight / 2;
      if (yTop > height + 4 || yTop + rowHeight < -4) continue;

      const idx = (((baseIndex + k) % items.length) + items.length) % items.length;
      const dist = Math.abs(slotPos);
      const isCenter = dist < 0.5;

      // Circular arc envelope so the whole stack forms a smooth half-circle
      const dy = Math.min(circleRadius * 0.96, Math.abs(slotCenterY - centerY));
      const circlePull = circleRadius - Math.sqrt(Math.max(0, circleRadius * circleRadius - dy * dy));
      const indentX = 42 + circlePull * 0.85;
      const barWidth = Math.max(120, width - indentX);

      // Left corner curves match circular silhouette
      const rTL = isCenter ? cornerR : (slotPos < 0 ? cornerR : 0);
      const rBL = isCenter ? cornerR : (slotPos > 0 ? cornerR : 0);

      const baseColor = palette[idx % palette.length];
      ctx.save();
      ctx.fillStyle = isCenter ? '#e11d48' : baseColor;
      ctx.globalAlpha = isCenter ? 1 : Math.max(0.32, 0.84 - dist * 0.1);

      drawCurvedSlotPath(ctx, indentX, yTop, barWidth, rowHeight - 1, rTL, rBL);
      ctx.fill();

      ctx.lineWidth = isCenter ? 2.2 : 1;
      ctx.strokeStyle = isCenter ? '#111827' : 'rgba(17, 24, 39, 0.22)';
      ctx.stroke();

      // Text
      const isDark = isCenter || baseColor === '#e11d48' || baseColor === '#be123c' || baseColor === '#d92638';
      ctx.fillStyle = isCenter ? '#ffffff' : (isDark ? 'rgba(255,255,255,0.88)' : '#111827');
      ctx.globalAlpha = isCenter ? 1 : Math.max(0.5, 0.92 - dist * 0.09);
      ctx.font = `${isCenter ? '800' : '700'} ${fontSize.toFixed(1)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      let label = items[idx];
      const maxTextWidth = barWidth - 40;
      if (ctx.measureText(label).width > maxTextWidth) {
        while (label.length > 2 && ctx.measureText(`${label}…`).width > maxTextWidth) {
          label = label.slice(0, -1);
        }
        label = `${label}…`;
      }

      ctx.fillText(label, indentX + 24, yTop + (rowHeight - 1) / 2);
      ctx.restore();
    }
  }

  function getSliceIndexAtPointer(angle, count) {
    if (count <= 0) return -1;
    const sliceAngle = (Math.PI * 2) / count;
    // Pointer is on the left side (Math.PI)
    const normalized = (((Math.PI - angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(normalized / sliceAngle) % count;
  }

  // ==================== SPIN ENGINE & PHYSICS DRAG-THROW ====================
  function clearRevealTimers() {
    revealTimers.forEach((t) => clearTimeout(t));
    revealTimers = [];
  }

  function clearMultiSpinSession() {
    if (multiNextSpinTimer) {
      clearTimeout(multiNextSpinTimer);
      multiNextSpinTimer = null;
    }
    multiSpinSession = null;
  }

  function renderLiveMultiWinners(winners) {
    if (!el.liveMultiWinnersList) return;
    if (!winners || winners.length === 0) {
      el.liveMultiWinnersList.classList.add('hidden');
      el.liveMultiWinnersList.innerHTML = '';
      return;
    }
    el.liveMultiWinnersList.classList.remove('hidden');
    el.liveMultiWinnersList.innerHTML = '';
    winners.forEach((name, idx) => {
      const li = document.createElement('li');
      const badge = document.createElement('span');
      badge.className = 'step-badge';
      badge.textContent = String(idx + 1);
      const text = document.createElement('span');
      text.textContent = name;
      li.appendChild(badge);
      li.appendChild(text);
      el.liveMultiWinnersList.appendChild(li);
    });
  }

  function startMultiSpinSession(totalCount) {
    if (isSpinning || state.participants.length === 0) return;
    const total = Math.max(1, Math.min(state.participants.length, Number(totalCount) || 1));
    if (total === 1) {
      clearMultiSpinSession();
      renderLiveMultiWinners([]);
      startSingleSpin();
      return;
    }

    if (autoRemoveTimer) {
      clearTimeout(autoRemoveTimer);
      autoRemoveTimer = null;
    }
    clearCurtainTimers();
    clearRevealTimers();
    clearMultiSpinSession();
    FireworksEngine.stop();

    multiSpinSession = {
      total,
      step: 1,
      winners: [],
    };
    state.currentWinners = [];
    pendingWinners = [];
    el.currentWinnerDisplay.classList.add('hidden');
    renderLiveMultiWinners([]);
    startSingleSpin();
  }

  function startSingleSpin() {
    if (isSpinning || state.participants.length === 0) return;

    if (autoRemoveTimer) {
      clearTimeout(autoRemoveTimer);
      autoRemoveTimer = null;
    }
    clearCurtainTimers();
    clearRevealTimers();

    if (!multiSpinSession) {
      pendingWinners = [];
      el.currentWinnerDisplay.classList.remove('hidden');
      FireworksEngine.stop();
      renderLiveMultiWinners([]);
    }

    isSpinning = true;
    el.winnerModal.classList.add('hidden');
    el.winnerStatusLabel.textContent = multiSpinSession
      ? `Mengundi Pemenang ${multiSpinSession.step} / ${multiSpinSession.total}...`
      : 'Mengundi...';
    el.spinBtn.disabled = true;
    el.spinBtn.textContent = 'SPINNING...';
    el.multiSpinBtns.forEach((btn) => {
      btn.disabled = true;
    });

    const mode = getEffectiveMode();
    const durationSec = Math.max(1, Math.min(30, Number(state.settings.spinDuration) || 6));
    const durationMs = durationSec * 1000;
    const startTime = performance.now();

    const startAngle = currentAngle;
    const extraSpins = (5 + Math.floor(Math.random() * 5)) * Math.PI * 2;
    const totalAngleDelta = extraSpins + Math.random() * Math.PI * 2;

    const count = state.participants.length;
    const startDrum = drumPosition;
    const totalDrumDelta = Math.max(36, count * 2) + Math.floor(Math.random() * count * 3) + Math.random();

    lastTickSlice = mode === 'drum'
      ? (((Math.round(drumPosition) % count) + count) % count)
      : getSliceIndexAtPointer(currentAngle, count);

    function easeOutQuart(t) {
      return 1 - Math.pow(1 - t, 4);
    }

    function frame(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = easeOutQuart(t);

      if (mode === 'drum') {
        drumPosition = startDrum + totalDrumDelta * eased;
      } else {
        currentAngle = startAngle + totalAngleDelta * eased;
      }

      const currentSlice = mode === 'drum'
        ? (((Math.round(drumPosition) % count) + count) % count)
        : getSliceIndexAtPointer(currentAngle, count);

      if (currentSlice !== lastTickSlice) {
        lastTickSlice = currentSlice;
        RouletteAudio.playTick(state.settings.duringSpinSound, state.settings.duringSpinVolume);
      }

      drawWheel();

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        finishSingleSpin(mode);
      }
    }

    requestAnimationFrame(frame);
  }

  function finishSingleSpin(mode = getEffectiveMode()) {
    isSpinning = false;
    el.spinBtn.textContent = 'START';

    const count = state.participants.length;
    const winnerIdx = mode === 'drum'
      ? (((Math.round(drumPosition) % count) + count) % count)
      : getSliceIndexAtPointer(currentAngle, count);
    const winnerName = state.participants[winnerIdx];
    if (!winnerName) {
      clearMultiSpinSession();
      updateCountersAndLabels();
      return;
    }

    if (state.currentWinner && !multiSpinSession) {
      state.previousWinner = state.currentWinner;
      state.previousWinners = (Array.isArray(state.currentWinners) && state.currentWinners.length > 0)
        ? [...state.currentWinners]
        : [state.currentWinner];
    } else if (multiSpinSession && multiSpinSession.step === 1 && state.currentWinner) {
      state.previousWinner = state.currentWinner;
      state.previousWinners = (Array.isArray(state.currentWinners) && state.currentWinners.length > 0)
        ? [...state.currentWinners]
        : [state.currentWinner];
    }

    // Play post-spin audio & speak this winner's name
    RouletteAudio.playPostSpin(state.settings.postSpinSound, state.settings.postSpinVolume);
    if (state.settings.speakWinner) {
      RouletteAudio.speakWinner(winnerName, { cancelPrevious: !multiSpinSession });
    }

    recordLog('spin_winner', {
      winner: winnerName,
      details: multiSpinSession
        ? `Pemenang ${multiSpinSession.step}/${multiSpinSession.total}: ${winnerName}`
        : `Pemenang terpilih: ${winnerName}`,
    });

    if (multiSpinSession) {
      multiSpinSession.winners.push(winnerName);
      pendingWinners = [...multiSpinSession.winners];
      state.currentWinners = [...multiSpinSession.winners];
      state.currentWinner = multiSpinSession.winners.join(' • ');
      renderLiveMultiWinners(multiSpinSession.winners);

      // Remove current winner from pool before next spin so it cannot repeat
      if (state.settings.autoRemoveWinner) {
        removeParticipantsList([winnerName], false);
      } else {
        // Temporarily keep in participants only if autoRemove is off; still update display
        saveLocalState();
        updateCountersAndLabels();
      }

      if (state.settings.winnerEffects) {
        FireworksEngine.celebrate(state.settings.effectType || 'both');
      }

      if (multiSpinSession.step < multiSpinSession.total && state.participants.length > 0) {
        el.winnerStatusLabel.textContent = `Pemenang ${multiSpinSession.step}/${multiSpinSession.total}: ${winnerName}`;
        el.spinBtn.disabled = true;
        el.multiSpinBtns.forEach((btn) => { btn.disabled = true; });

        multiSpinSession.step += 1;
        multiNextSpinTimer = setTimeout(() => {
          multiNextSpinTimer = null;
          startSingleSpin();
        }, 1600);
        return;
      }

      // Final spin of multi-spin completed -> show final multi-winner popup
      const allWinners = [...multiSpinSession.winners];
      multiSpinSession = null;
      showWinnerPopup(allWinners, !state.settings.autoRemoveWinner);
      return;
    }

    // Standard 1X spin
    pendingWinners = [winnerName];
    state.currentWinners = [winnerName];
    state.currentWinner = winnerName;
    saveLocalState();
    updateCountersAndLabels();

    if (state.settings.winnerEffects) {
      FireworksEngine.celebrate(state.settings.effectType || 'both');
    }

    showWinnerPopup([winnerName], state.settings.autoRemoveWinner);
  }

  function showWinnerPopup(winners, scheduleAutoRemove = false) {
    if (!state.settings.winnerEffects || !state.settings.showWinnerPopup) {
      if (scheduleAutoRemove) {
        autoRemoveTimer = setTimeout(() => {
          removeParticipantsList(winners);
        }, 2000);
      }
      return;
    }

    el.winnerPopupCard.classList.toggle('no-anim', !state.settings.animatePopup);
    el.winnerPopupTitle.textContent = winners.length > 1
      ? `${state.settings.popupTitle || 'Result:'} (${winners.length} Pemenang)`
      : (state.settings.popupTitle || 'Result:');

    if (winners.length === 1) {
      el.winnerPopupName.classList.remove('hidden');
      el.winnerPopupName.textContent = winners[0];
      el.winnerMultiList.classList.add('hidden');
      el.winnerMultiList.innerHTML = '';
    } else {
      el.winnerPopupName.classList.add('hidden');
      el.winnerMultiList.classList.remove('hidden');
      el.winnerMultiList.innerHTML = '';

      winners.forEach((w, idx) => {
        const item = document.createElement('div');
        item.className = 'winner-multi-item';
        const num = document.createElement('span');
        num.className = 'winner-multi-num';
        num.textContent = String(idx + 1);
        const text = document.createElement('span');
        text.className = 'winner-multi-text';
        text.textContent = w;
        item.appendChild(num);
        item.appendChild(text);
        el.winnerMultiList.appendChild(item);

        // Reveal earlier winners immediately and animate final winner in
        if (idx < winners.length - 1) {
          item.classList.add('revealed');
        } else {
          const timer = setTimeout(() => {
            item.classList.add('revealed');
          }, 150);
          revealTimers.push(timer);
        }
      });
    }

    el.removeWinnerManualBtn.classList.toggle(
      'hidden',
      !state.settings.showRemoveOption || state.settings.autoRemoveWinner
    );

    if (state.settings.autoRemoveWinner) {
      el.winnerAutoRemoveNote.textContent = winners.length > 1
        ? 'Semua pemenang telah dihapus dari daftar undian.'
        : 'Menghapus pemenang dari daftar dalam 2 detik...';
      el.winnerAutoRemoveNote.classList.remove('hidden');
    } else {
      el.winnerAutoRemoveNote.classList.add('hidden');
    }

    el.winnerModal.classList.remove('hidden');

    if (scheduleAutoRemove) {
      autoRemoveTimer = setTimeout(() => {
        removeParticipantsList(winners);
        el.winnerAutoRemoveNote.textContent = 'Pemenang telah dihapus dari daftar undian.';
      }, 2000);
    }
  }

  function removeParticipantsList(names, resetPending = true) {
    let removedAny = false;
    names.forEach((name) => {
      const idx = state.participants.indexOf(name);
      if (idx !== -1) {
        state.participants.splice(idx, 1);
        state.drawn.push(name);
        removedAny = true;
        recordLog('remove_winner', {
          winner: name,
          details: `Nama '${name}' dipindahkan ke daftar sudah diundi.`,
        });
      }
    });
    if (!removedAny) return;
    if (resetPending) pendingWinners = [];
    saveLocalState();
    updateCountersAndLabels();
    drawWheel();
    renderStandbyBackground();
  }

  // ==================== PHYSICS DRAG & THROW SPIN ====================
  function setupWheelDragAndThrow() {
    let pointerDown = false;
    let isDragging = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let lastAngle = 0;
    let lastY = 0;
    let samples = [];

    function getPointerAngle(clientX, clientY) {
      const rect = el.wheelCanvas.getBoundingClientRect();
      const size = Math.min(rect.width, rect.height);
      const cx = rect.left + size / 2;
      const cy = rect.top + size / 2;
      return Math.atan2(clientY - cy, clientX - cx);
    }

    function normalizeAngleDelta(d) {
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    }

    el.wheelCanvas.addEventListener('pointerdown', (e) => {
      if (isSpinning || state.participants.length === 0 || multiSpinSession) return;
      pointerDown = true;
      isDragging = false;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastY = e.clientY;
      lastAngle = getPointerAngle(e.clientX, e.clientY);
      samples = [{ t: performance.now(), delta: 0 }];
      el.wheelCanvas.setPointerCapture(pointerId);
      el.wheelCanvas.classList.add('grabbing');
    });

    el.wheelCanvas.addEventListener('pointermove', (e) => {
      if (!pointerDown || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const dyTotal = e.clientY - startY;
      if (!isDragging && Math.hypot(dx, dyTotal) > 6) {
        isDragging = true;
        FireworksEngine.stop();
        el.winnerModal.classList.add('hidden');
      }
      if (!isDragging) return;

      const mode = getEffectiveMode();
      const now = performance.now();
      const count = state.participants.length;
      let delta = 0;

      if (mode === 'drum') {
        const rect = el.wheelCanvas.getBoundingClientRect();
        const rowHeight = Math.max(40, rect.height / 9);
        const dy = e.clientY - lastY;
        lastY = e.clientY;
        delta = -dy / rowHeight;
        drumPosition += delta;
      } else {
        const angle = getPointerAngle(e.clientX, e.clientY);
        delta = normalizeAngleDelta(angle - lastAngle);
        lastAngle = angle;
        currentAngle += delta;
      }

      samples.push({ t: now, delta });
      samples = samples.filter((s) => now - s.t <= 100);

      const currentSlice = mode === 'drum'
        ? (((Math.round(drumPosition) % count) + count) % count)
        : getSliceIndexAtPointer(currentAngle, count);
      if (currentSlice !== lastTickSlice) {
        lastTickSlice = currentSlice;
        RouletteAudio.playTick(state.settings.duringSpinSound, state.settings.duringSpinVolume);
      }

      drawWheel();
    });

    function handlePointerEnd(e) {
      if (!pointerDown || e.pointerId !== pointerId) return;
      pointerDown = false;
      el.wheelCanvas.classList.remove('grabbing');
      try {
        el.wheelCanvas.releasePointerCapture(pointerId);
      } catch {
        // Ignore if already released
      }

      if (!isDragging) {
        startMultiSpinSession(1);
        return;
      }

      const mode = getEffectiveMode();
      const now = performance.now();
      const recent = samples.filter((s) => now - s.t <= 100);
      let totalDelta = 0;
      recent.forEach((s) => { totalDelta += s.delta; });
      const spanSec = recent.length > 1
        ? Math.max(0.016, (recent[recent.length - 1].t - recent[0].t) / 1000)
        : 0.05;

      let velocity = totalDelta / spanSec;
      const minThreshold = mode === 'drum' ? 1.8 : 0.9;
      if (Math.abs(velocity) < minThreshold) {
        return;
      }

      // Clamp extreme fling speeds and launch physics momentum spin
      const maxSpeed = mode === 'drum' ? 75 : 36;
      velocity = Math.max(-maxSpeed, Math.min(maxSpeed, velocity));

      isSpinning = true;
      pendingWinners = [];
      renderLiveMultiWinners([]);
      el.winnerStatusLabel.textContent = 'Mengundi...';
      el.spinBtn.disabled = true;
      el.spinBtn.textContent = 'SPINNING...';
      el.multiSpinBtns.forEach((btn) => { btn.disabled = true; });

      let prevTime = performance.now();
      const count = state.participants.length;
      const stopThreshold = mode === 'drum' ? 0.14 : 0.06;

      function physicsFrame(ts) {
        const dt = Math.min(0.05, Math.max(0.001, (ts - prevTime) / 1000));
        prevTime = ts;

        if (mode === 'drum') {
          drumPosition += velocity * dt;
        } else {
          currentAngle += velocity * dt;
        }

        // Exponential friction tuned for natural ~2.5-5s coasting
        velocity *= Math.pow(0.46, dt);

        const currentSlice = mode === 'drum'
          ? (((Math.round(drumPosition) % count) + count) % count)
          : getSliceIndexAtPointer(currentAngle, count);
        if (currentSlice !== lastTickSlice) {
          lastTickSlice = currentSlice;
          RouletteAudio.playTick(state.settings.duringSpinSound, state.settings.duringSpinVolume);
        }

        drawWheel();

        if (Math.abs(velocity) > stopThreshold) {
          requestAnimationFrame(physicsFrame);
        } else {
          finishSingleSpin(mode);
        }
      }

      requestAnimationFrame(physicsFrame);
    }

    el.wheelCanvas.addEventListener('pointerup', handlePointerEnd);
    el.wheelCanvas.addEventListener('pointercancel', handlePointerEnd);
  }

  function resetDrawnPool() {
    if (state.drawn.length === 0) return;
    state.participants = [...state.participants, ...state.drawn];
    state.drawn = [];
    state.currentWinner = null;
    saveLocalState();
    updateCountersAndLabels();
    drawWheel();
    renderStandbyBackground();
    syncSettingsFormFromState();
    recordLog('reset_pool', { details: 'Semua peserta dikembalikan ke daftar belum diundi.' });
    showToast('Semua peserta dikembalikan ke daftar undian.', true);
  }

  // ==================== SETTINGS MODAL & TABS ====================
  function openSettingsModal(defaultTab = 'tabParticipants') {
    syncSettingsFormFromState();
    activateTab(defaultTab);
    el.settingsModal.classList.remove('hidden');
    if (defaultTab === 'tabConfigLogs') {
      loadRecentConfigs();
      loadLogs();
    }
  }

  function closeSettingsModal() {
    RouletteAudio.stopAll();
    el.settingsModal.classList.add('hidden');
  }

  function activateTab(tabId) {
    el.tabBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    el.tabPanels.forEach((panel) => {
      panel.classList.toggle('active', panel.id === tabId);
    });
    if (tabId === 'tabConfigLogs') {
      loadRecentConfigs();
      loadLogs();
    }
  }

  function syncSettingsFormFromState() {
    const s = state.settings;
    el.namesTextarea.value = state.participants.join('\n');
    updateParticipantModalStats();

    el.duringSpinSoundSelect.value = s.duringSpinSound;
    el.duringSpinVolumeRange.value = s.duringSpinVolume;
    el.duringSpinVolumeVal.textContent = s.duringSpinVolume;
    el.spinDurationRange.value = s.spinDuration;
    el.spinDurationVal.textContent = s.spinDuration;

    el.postSpinSoundSelect.value = s.postSpinSound;
    el.postSpinVolumeRange.value = s.postSpinVolume;
    el.postSpinVolumeVal.textContent = s.postSpinVolume;
    el.speakWinnerCheck.checked = s.speakWinner;
    el.winnerEffectsCheck.checked = s.winnerEffects;
    el.winnerEffectsGroup.classList.toggle('disabled', !s.winnerEffects);
    el.showWinnerPopupCheck.checked = s.showWinnerPopup;
    el.animatePopupCheck.checked = s.animatePopup;
    el.effectTypeSelect.value = s.effectType;
    el.popupTitleInput.value = s.popupTitle;
    el.autoRemoveWinnerCheck.checked = s.autoRemoveWinner;
    el.showRemoveOptionCheck.checked = s.showRemoveOption;

    el.themePresetSelect.value = s.themePreset;
    el.standbyTitleInput.value = s.standbyTitle;
    el.wheelModeSelect.value = s.wheelMode || 'auto';
    el.wheelPaletteSelect.value = s.wheelPalette;
    el.wheelFontScaleRange.value = s.wheelFontScale;
    el.wheelFontScaleVal.textContent = s.wheelFontScale;
  }

  function updateParticipantModalStats() {
    const parsed = parseNamesFromText(el.namesTextarea.value);
    el.inputActiveCount.textContent = String(parsed.length);
    el.inputDrawnCount.textContent = String(state.drawn.length);
    el.drawnListCount.textContent = String(state.drawn.length);

    el.drawnChipsContainer.innerHTML = '';
    if (state.drawn.length === 0) {
      const span = document.createElement('span');
      span.className = 'empty-muted';
      span.textContent = 'Belum ada nama yang diundi.';
      el.drawnChipsContainer.appendChild(span);
      return;
    }

    state.drawn.forEach((name, idx) => {
      const chip = document.createElement('span');
      chip.className = 'drawn-chip';
      chip.textContent = name;
      const restoreBtn = document.createElement('button');
      restoreBtn.type = 'button';
      restoreBtn.title = 'Kembalikan ke daftar';
      restoreBtn.textContent = '×';
      restoreBtn.addEventListener('click', () => {
        state.drawn.splice(idx, 1);
        const currentList = parseNamesFromText(el.namesTextarea.value);
        currentList.push(name);
        el.namesTextarea.value = currentList.join('\n');
        updateParticipantModalStats();
      });
      chip.appendChild(restoreBtn);
      el.drawnChipsContainer.appendChild(chip);
    });
  }

  function applySettingsFromModal() {
    state.participants = parseNamesFromText(el.namesTextarea.value);
    state.settings = {
      duringSpinSound: el.duringSpinSoundSelect.value,
      duringSpinVolume: Number(el.duringSpinVolumeRange.value),
      spinDuration: Number(el.spinDurationRange.value),
      postSpinSound: el.postSpinSoundSelect.value,
      postSpinVolume: Number(el.postSpinVolumeRange.value),
      speakWinner: el.speakWinnerCheck.checked,
      winnerEffects: el.winnerEffectsCheck.checked,
      showWinnerPopup: el.showWinnerPopupCheck.checked,
      animatePopup: el.animatePopupCheck.checked,
      effectType: el.effectTypeSelect.value,
      popupTitle: el.popupTitleInput.value.trim() || 'Result:',
      autoRemoveWinner: el.autoRemoveWinnerCheck.checked,
      showRemoveOption: el.showRemoveOptionCheck.checked,
      themePreset: el.themePresetSelect.value,
      standbyTitle: el.standbyTitleInput.value.trim() || 'Ruang Tunggu...',
      wheelMode: el.wheelModeSelect.value,
      wheelPalette: el.wheelPaletteSelect.value,
      wheelFontScale: Number(el.wheelFontScaleRange.value),
    };

    saveLocalState();
    applyTheme();
    renderStandbyBackground();
    updateCountersAndLabels();
    drawWheel();
    closeSettingsModal();
    showToast('Pengaturan berhasil diterapkan!', true);
  }

  // ==================== CONFIG SAVE / RESTORE & LOGS ====================
  async function saveConfigToJson() {
    // Sync current textarea & form values before saving
    state.participants = parseNamesFromText(el.namesTextarea.value);
    const payload = {
      name: el.configNameInput.value.trim(),
      participants: state.participants,
      drawn: state.drawn,
      previous_winner: state.previousWinner,
      settings: {
        ...state.settings,
        duringSpinSound: el.duringSpinSoundSelect.value,
        duringSpinVolume: Number(el.duringSpinVolumeRange.value),
        spinDuration: Number(el.spinDurationRange.value),
        postSpinSound: el.postSpinSoundSelect.value,
        postSpinVolume: Number(el.postSpinVolumeRange.value),
        speakWinner: el.speakWinnerCheck.checked,
        winnerEffects: el.winnerEffectsCheck.checked,
        showWinnerPopup: el.showWinnerPopupCheck.checked,
        animatePopup: el.animatePopupCheck.checked,
        effectType: el.effectTypeSelect.value,
        popupTitle: el.popupTitleInput.value.trim() || 'Result:',
        autoRemoveWinner: el.autoRemoveWinnerCheck.checked,
        showRemoveOption: el.showRemoveOptionCheck.checked,
        themePreset: el.themePresetSelect.value,
        standbyTitle: el.standbyTitleInput.value.trim() || 'Ruang Tunggu...',
        wheelMode: el.wheelModeSelect.value,
        wheelPalette: el.wheelPaletteSelect.value,
        wheelFontScale: Number(el.wheelFontScaleRange.value),
      },
    };

    try {
      const res = await apiPost('save_config', payload);
      if (!res.ok) {
        showToast(res.error || 'Gagal menyimpan konfigurasi.');
        return;
      }
      state.activeConfigCode = res.code;
      saveLocalState();
      el.generatedCodeText.textContent = res.code;
      el.generatedCodeBanner.classList.remove('hidden');
      el.configNameInput.value = '';
      await recordLog('config_save', {
        config_code: res.code,
        details: `Konfigurasi '${res.config.name}' disimpan (${res.code}).`,
      });
      loadRecentConfigs();
      loadLogs();
      showToast(`Konfigurasi tersimpan! Kode: ${res.code}`, true);
    } catch {
      showToast('Gagal menghubungi server PHP untuk menyimpan JSON.');
    }
  }

  async function restoreConfigByCode(code) {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) {
      el.restoreStatusMsg.textContent = 'Masukkan kode konfigurasi terlebih dahulu.';
      el.restoreStatusMsg.className = 'status-msg error';
      return;
    }

    try {
      const res = await apiGet('get_config', { code: cleanCode });
      if (!res.ok || !res.config) {
        el.restoreStatusMsg.textContent = res.error || 'Kode tidak ditemukan.';
        el.restoreStatusMsg.className = 'status-msg error';
        return;
      }

      const cfg = res.config;
      state.participants = Array.isArray(cfg.participants) ? cfg.participants : [];
      state.drawn = Array.isArray(cfg.drawn) ? cfg.drawn : [];
      state.previousWinner = cfg.previous_winner || null;
      state.currentWinner = null;
      state.activeConfigCode = cfg.code;
      state.settings = {
        ...DEFAULT_STATE.settings,
        ...(cfg.settings || {}),
      };

      saveLocalState();
      syncSettingsFormFromState();
      applyTheme();
      renderStandbyBackground();
      updateCountersAndLabels();
      drawWheel();

      el.restoreStatusMsg.textContent = `Berhasil restore '${cfg.name}' (${cfg.code})!`;
      el.restoreStatusMsg.className = 'status-msg success';
      el.restoreCodeInput.value = cfg.code;

      await recordLog('config_restore', {
        config_code: cfg.code,
        details: `Konfigurasi '${cfg.name}' di-restore dari kode ${cfg.code}.`,
      });
      loadLogs();
      showToast(`Konfigurasi ${cfg.code} berhasil di-restore!`, true);
    } catch {
      el.restoreStatusMsg.textContent = 'Gagal menghubungi server PHP.';
      el.restoreStatusMsg.className = 'status-msg error';
    }
  }

  async function loadRecentConfigs() {
    try {
      const res = await apiGet('list_configs');
      const list = res.configs || [];
      el.recentConfigsList.innerHTML = '';

      if (list.length === 0) {
        el.recentConfigsList.innerHTML = '<div class="empty-muted">Belum ada konfigurasi tersimpan.</div>';
        return;
      }

      list.forEach((cfg) => {
        const item = document.createElement('div');
        item.className = 'recent-item';

        const info = document.createElement('div');
        info.className = 'recent-item-info';

        const title = document.createElement('div');
        title.className = 'recent-item-title';
        title.innerHTML = `<span class="code-pill">${escapeHtml(cfg.code)}</span> ${escapeHtml(cfg.name || 'Konfigurasi')}`;

        const meta = document.createElement('div');
        meta.className = 'recent-item-meta';
        const pCount = Array.isArray(cfg.participants) ? cfg.participants.length : 0;
        const dCount = Array.isArray(cfg.drawn) ? cfg.drawn.length : 0;
        meta.textContent = `Aktif: ${pCount} | Diundi: ${dCount} • ${formatTime(cfg.created_at)}`;

        info.appendChild(title);
        info.appendChild(meta);

        const actions = document.createElement('div');
        actions.className = 'recent-item-actions';

        const restoreBtn = document.createElement('button');
        restoreBtn.type = 'button';
        restoreBtn.className = 'btn-outline';
        restoreBtn.textContent = 'Restore';
        restoreBtn.addEventListener('click', () => restoreConfigByCode(cfg.code));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn-outline danger';
        delBtn.textContent = 'Hapus';
        delBtn.addEventListener('click', async () => {
          await apiPost('delete_config', { code: cfg.code });
          loadRecentConfigs();
        });

        actions.appendChild(restoreBtn);
        actions.appendChild(delBtn);

        item.appendChild(info);
        item.appendChild(actions);
        el.recentConfigsList.appendChild(item);
      });
    } catch {
      el.recentConfigsList.innerHTML = '<div class="empty-muted">Tidak dapat memuat konfigurasi (pastikan XAMPP Apache aktif).</div>';
    }
  }

  async function loadLogs() {
    try {
      const res = await apiGet('list_logs', { limit: 100 });
      const logs = res.logs || [];
      el.logsListContainer.innerHTML = '';

      if (logs.length === 0) {
        el.logsListContainer.innerHTML = '<div class="empty-muted">Belum ada log aktivitas.</div>';
        return;
      }

      logs.forEach((log) => {
        const item = document.createElement('div');
        item.className = 'log-item';

        const info = document.createElement('div');
        info.className = 'log-item-info';

        const title = document.createElement('div');
        title.className = 'recent-item-title';
        title.innerHTML = `<span class="code-pill">${escapeHtml(log.type)}</span> ${escapeHtml(log.details || log.winner || '-')}`;

        const meta = document.createElement('div');
        meta.className = 'log-item-meta';
        const counts = log.total_count !== null ? `Diundi: ${log.drawn_count}/${log.total_count} • ` : '';
        meta.textContent = `${counts}${formatTime(log.timestamp)}`;

        info.appendChild(title);
        info.appendChild(meta);
        item.appendChild(info);
        el.logsListContainer.appendChild(item);
      });
    } catch {
      el.logsListContainer.innerHTML = '<div class="empty-muted">Gagal memuat log JSON.</div>';
    }
  }

  function formatTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ==================== FULLSCREEN ====================
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  function syncFullscreenIcons() {
    const isFs = Boolean(document.fullscreenElement);
    document.querySelectorAll('.fullscreen-toggle-btn').forEach((btn) => {
      const enterIcon = btn.querySelector('.icon-fs-enter');
      const exitIcon = btn.querySelector('.icon-fs-exit');
      if (enterIcon) enterIcon.classList.toggle('hidden', isFs);
      if (exitIcon) exitIcon.classList.toggle('hidden', !isFs);
    });
  }

  // ==================== EVENT LISTENERS ====================
  function bindEvents() {
    el.startRoulettePageBtn.addEventListener('click', () => switchView('roulette', true));
    el.backToStandbyBtn.addEventListener('click', () => switchView('standby'));

    el.standbyFullscreenBtn.addEventListener('click', toggleFullscreen);
    el.rouletteFullscreenBtn.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', syncFullscreenIcons);

    el.standbySettingsBtn.addEventListener('click', () => openSettingsModal('tabParticipants'));
    el.standbyRestoreBtn.addEventListener('click', () => openSettingsModal('tabConfigLogs'));
    el.rouletteSettingsBtn.addEventListener('click', () => openSettingsModal('tabWhileSpinning'));
    el.rouletteLogsBtn.addEventListener('click', () => openSettingsModal('tabConfigLogs'));
    el.quickPageDesignBtn.addEventListener('click', () => activateTab('tabWheelDesign'));

    el.closeSettingsXBtn.addEventListener('click', closeSettingsModal);
    el.cancelSettingsBtn.addEventListener('click', closeSettingsModal);
    el.applySettingsBtn.addEventListener('click', applySettingsFromModal);

    el.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => activateTab(btn.dataset.tab));
    });

    el.spinBtn.addEventListener('click', () => startMultiSpinSession(1));
    el.multiSpinBtns.forEach((btn) => {
      btn.addEventListener('click', () => startMultiSpinSession(Number(btn.dataset.count) || 2));
    });
    setupWheelDragAndThrow();
    el.resetPoolQuickBtn.addEventListener('click', resetDrawnPool);

    el.closeWinnerModalBtn.addEventListener('click', () => {
      clearRevealTimers();
      FireworksEngine.stop();
      el.winnerModal.classList.add('hidden');
    });
    el.removeWinnerManualBtn.addEventListener('click', () => {
      clearRevealTimers();
      FireworksEngine.stop();
      if (pendingWinners.length > 0) {
        removeParticipantsList(pendingWinners);
      } else if (state.currentWinner) {
        removeParticipantsList([state.currentWinner]);
      }
      el.winnerModal.classList.add('hidden');
    });

    // Participants tab tools
    el.namesTextarea.addEventListener('input', updateParticipantModalStats);
    el.dedupeNamesBtn.addEventListener('click', () => {
      const unique = [...new Set(parseNamesFromText(el.namesTextarea.value))];
      el.namesTextarea.value = unique.join('\n');
      updateParticipantModalStats();
      showToast('Duplikat dihapus.');
    });
    el.shuffleNamesBtn.addEventListener('click', () => {
      const arr = parseNamesFromText(el.namesTextarea.value);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      el.namesTextarea.value = arr.join('\n');
      updateParticipantModalStats();
      showToast('Urutan nama diacak.');
    });
    el.sampleNamesBtn.addEventListener('click', () => {
      el.namesTextarea.value = DEFAULT_NAMES.join('\n');
      updateParticipantModalStats();
    });
    el.resetDrawnBtn.addEventListener('click', () => {
      const current = parseNamesFromText(el.namesTextarea.value);
      el.namesTextarea.value = [...current, ...state.drawn].join('\n');
      state.drawn = [];
      updateParticipantModalStats();
      showToast('Nama yang sudah diundi dikembalikan.');
    });
    el.clearNamesBtn.addEventListener('click', () => {
      el.namesTextarea.value = '';
      updateParticipantModalStats();
    });

    // Sliders live labels
    el.duringSpinVolumeRange.addEventListener('input', (e) => {
      el.duringSpinVolumeVal.textContent = e.target.value;
    });
    el.spinDurationRange.addEventListener('input', (e) => {
      el.spinDurationVal.textContent = e.target.value;
    });
    el.postSpinVolumeRange.addEventListener('input', (e) => {
      el.postSpinVolumeVal.textContent = e.target.value;
    });
    el.wheelFontScaleRange.addEventListener('input', (e) => {
      el.wheelFontScaleVal.textContent = e.target.value;
    });
    el.winnerEffectsCheck.addEventListener('change', (e) => {
      el.winnerEffectsGroup.classList.toggle('disabled', !e.target.checked);
    });

    // Sound preview buttons
    el.playDuringSoundBtn.addEventListener('click', () => {
      RouletteAudio.previewDuring(el.duringSpinSoundSelect.value, el.duringSpinVolumeRange.value);
    });
    el.playPostSoundBtn.addEventListener('click', () => {
      RouletteAudio.previewPost(el.postSpinSoundSelect.value, el.postSpinVolumeRange.value);
    });
    el.stopSoundBtn1.addEventListener('click', () => RouletteAudio.stopAll());
    el.stopSoundBtn2.addEventListener('click', () => RouletteAudio.stopAll());

    // Config save / restore & logs
    el.saveConfigBtn.addEventListener('click', saveConfigToJson);
    el.copyGeneratedCodeBtn.addEventListener('click', async () => {
      const code = el.generatedCodeText.textContent;
      if (navigator.clipboard && code) {
        await navigator.clipboard.writeText(code);
        showToast(`Kode ${code} disalin!`, true);
      }
    });
    el.restoreCodeBtn.addEventListener('click', () => restoreConfigByCode(el.restoreCodeInput.value));
    el.refreshConfigsBtn.addEventListener('click', loadRecentConfigs);
    el.refreshLogsBtn.addEventListener('click', loadLogs);
    el.downloadLogsBtn.addEventListener('click', () => {
      window.open('data/logs.json', '_blank');
    });
    el.clearLogsBtn.addEventListener('click', async () => {
      await apiPost('clear_logs');
      loadLogs();
      showToast('Log berhasil dibersihkan.');
    });

    window.addEventListener('resize', drawWheel);
  }

  // ==================== INIT ====================
  function init() {
    applyTheme();
    renderStandbyBackground();
    updateCountersAndLabels();
    drawWheel();
    bindEvents();
  }

  init();
})();
