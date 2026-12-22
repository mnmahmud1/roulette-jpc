/**
 * Web Audio API synthesizer for JPC Doorprize Roulette
 * Zero external audio files required; works 100% offline.
 */
const RouletteAudio = (() => {
  let ctx = null;
  let previewTimer = null;

  function getContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    getContext();
  }

  function gainFromVolume(volume) {
    return Math.max(0, Math.min(1, Number(volume) / 100));
  }

  function playTick(type = 'ticker', volume = 50) {
    if (type === 'none' || volume <= 0) return;
    const ac = getContext();
    if (!ac) return;

    const now = ac.currentTime;
    const vol = gainFromVolume(volume) * 0.45;
    const osc = ac.createOscillator();
    const gain = ac.createGain();

    if (type === 'ticker') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.035);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    } else if (type === 'wooden') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.05);
      gain.gain.setValueAtTime(vol * 1.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === 'soft') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.025);
      gain.gain.setValueAtTime(vol * 0.7, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    } else if (type === 'casino') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.028);
      gain.gain.setValueAtTime(vol * 0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    }
  }

  function playNote(ac, freq, startTime, duration, vol, type = 'triangle') {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  function playPostSpin(type = 'success6', volume = 50) {
    if (type === 'none' || volume <= 0) return;
    const ac = getContext();
    if (!ac) return;

    const now = ac.currentTime;
    const vol = gainFromVolume(volume) * 0.32;

    if (type === 'success6') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        playNote(ac, f, now + idx * 0.09, 0.32, vol, 'triangle');
      });
      playNote(ac, 1046.5, now + 0.38, 0.65, vol * 1.1, 'sine');
    } else if (type === 'fanfare') {
      const seq = [
        [523.25, 0, 0.14],
        [523.25, 0.15, 0.14],
        [523.25, 0.3, 0.14],
        [659.25, 0.46, 0.45],
        [587.33, 0.72, 0.16],
        [783.99, 0.9, 0.65],
      ];
      seq.forEach(([f, offset, dur]) => playNote(ac, f, now + offset, dur, vol, 'sawtooth'));
    } else if (type === 'chime') {
      [880, 1108.73, 1318.51, 1760].forEach((f, idx) => {
        playNote(ac, f, now + idx * 0.07, 0.55, vol * 0.9, 'sine');
      });
    } else if (type === 'applause') {
      // Filtered noise burst + celebratory bell
      const bufferSize = ac.sampleRate * 1.2;
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.55));
      }
      const noise = ac.createBufferSource();
      noise.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, now);
      const nGain = ac.createGain();
      nGain.gain.setValueAtTime(vol * 0.9, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ac.destination);
      noise.start(now);

      playNote(ac, 783.99, now, 0.4, vol, 'triangle');
      playNote(ac, 1046.5, now + 0.15, 0.6, vol, 'triangle');
    } else if (type === 'cheer_applause') {
      // Multi-layered crowd cheer + staggered realistic hand-claps + victory chord
      const totalDur = 2.8;
      const crowdSize = Math.floor(ac.sampleRate * totalDur);
      const crowdBuffer = ac.createBuffer(1, crowdSize, ac.sampleRate);
      const crowdData = crowdBuffer.getChannelData(0);
      for (let i = 0; i < crowdSize; i++) {
        const t = i / ac.sampleRate;
        const env = Math.min(1, t / 0.18) * Math.exp(-Math.max(0, t - 0.5) / 1.15);
        crowdData[i] = (Math.random() * 2 - 1) * env;
      }

      // Crowd cheer formant (warm vocal-like swell)
      const crowdSrc = ac.createBufferSource();
      crowdSrc.buffer = crowdBuffer;
      const crowdFilter = ac.createBiquadFilter();
      crowdFilter.type = 'bandpass';
      crowdFilter.frequency.setValueAtTime(620, now);
      crowdFilter.frequency.linearRampToValueAtTime(920, now + 0.55);
      crowdFilter.frequency.linearRampToValueAtTime(680, now + 2.5);
      crowdFilter.Q.setValueAtTime(1.4, now);
      const crowdGain = ac.createGain();
      crowdGain.gain.setValueAtTime(vol * 0.85, now);
      crowdSrc.connect(crowdFilter);
      crowdFilter.connect(crowdGain);
      crowdGain.connect(ac.destination);
      crowdSrc.start(now);

      // Individual overlapping hand claps
      const clapLen = Math.floor(ac.sampleRate * 0.045);
      const clapCount = 34;
      for (let c = 0; c < clapCount; c++) {
        const offset = (c / clapCount) * 2.1 + Math.random() * 0.09;
        const clapBuf = ac.createBuffer(1, clapLen, ac.sampleRate);
        const clapData = clapBuf.getChannelData(0);
        for (let j = 0; j < clapLen; j++) {
          clapData[j] = (Math.random() * 2 - 1) * Math.exp(-j / (ac.sampleRate * 0.011));
        }
        const clapSrc = ac.createBufferSource();
        clapSrc.buffer = clapBuf;
        const clapFilter = ac.createBiquadFilter();
        clapFilter.type = 'bandpass';
        clapFilter.frequency.setValueAtTime(1100 + Math.random() * 900, now + offset);
        clapFilter.Q.setValueAtTime(1.1, now + offset);
        const clapGain = ac.createGain();
        const fadeOut = Math.max(0.18, 1 - offset / 2.6);
        clapGain.gain.setValueAtTime(vol * 0.55 * fadeOut, now + offset);
        clapSrc.connect(clapFilter);
        clapFilter.connect(clapGain);
        clapGain.connect(ac.destination);
        clapSrc.start(now + offset);
      }

      // Celebratory victory fanfare chord underneath
      playNote(ac, 523.25, now, 0.35, vol * 0.65, 'triangle');
      playNote(ac, 659.25, now + 0.08, 0.45, vol * 0.65, 'triangle');
      playNote(ac, 783.99, now + 0.16, 0.55, vol * 0.7, 'triangle');
      playNote(ac, 1046.5, now + 0.24, 0.85, vol * 0.75, 'sine');
    }
  }

  function playGrandOpening(volume = 65) {
    if (volume <= 0) return;
    const ac = getContext();
    if (!ac) return;

    const now = ac.currentTime;
    const vol = gainFromVolume(volume) * 0.38;

    // 1. Timpani / Grand Ceremonial Drum Roll & Boom
    const drumOsc = ac.createOscillator();
    const drumGain = ac.createGain();
    drumOsc.type = 'sine';
    drumOsc.frequency.setValueAtTime(110, now);
    drumOsc.frequency.exponentialRampToValueAtTime(48, now + 0.45);
    drumGain.gain.setValueAtTime(vol * 1.35, now);
    drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    drumOsc.connect(drumGain);
    drumGain.connect(ac.destination);
    drumOsc.start(now);
    drumOsc.stop(now + 0.6);

    // 2. Grand Ceremony Brass Fanfare (C5 - G4 - C5 - E5 - G5 - C6)
    const fanfare = [
      [523.25, 0.02, 0.18, 'sawtooth', 0.45],
      [392.0, 0.22, 0.16, 'sawtooth', 0.42],
      [523.25, 0.4, 0.22, 'sawtooth', 0.5],
      [659.25, 0.64, 0.22, 'sawtooth', 0.52],
      [783.99, 0.88, 0.3, 'sawtooth', 0.56],
      [1046.5, 1.2, 1.35, 'triangle', 0.72],
      [523.25, 1.2, 1.35, 'sine', 0.55],
      [783.99, 1.2, 1.35, 'sine', 0.5],
    ];
    fanfare.forEach(([freq, offset, dur, wave, mul]) => {
      playNote(ac, freq, now + offset, dur, vol * mul, wave);
    });

    // 3. Crowd Cheer & Applause Swell (3 seconds)
    const totalDur = 3.0;
    const crowdSize = Math.floor(ac.sampleRate * totalDur);
    const crowdBuffer = ac.createBuffer(1, crowdSize, ac.sampleRate);
    const crowdData = crowdBuffer.getChannelData(0);
    for (let i = 0; i < crowdSize; i++) {
      const t = i / ac.sampleRate;
      const env = Math.min(1, t / 0.3) * Math.exp(-Math.max(0, t - 1.1) / 1.1);
      crowdData[i] = (Math.random() * 2 - 1) * env;
    }
    const crowdSrc = ac.createBufferSource();
    crowdSrc.buffer = crowdBuffer;
    const crowdFilter = ac.createBiquadFilter();
    crowdFilter.type = 'bandpass';
    crowdFilter.frequency.setValueAtTime(640, now);
    crowdFilter.frequency.linearRampToValueAtTime(980, now + 0.85);
    crowdFilter.frequency.linearRampToValueAtTime(700, now + 2.8);
    crowdFilter.Q.setValueAtTime(1.2, now);
    const crowdGain = ac.createGain();
    crowdGain.gain.setValueAtTime(vol * 0.9, now + 0.1);
    crowdSrc.connect(crowdFilter);
    crowdFilter.connect(crowdGain);
    crowdGain.connect(ac.destination);
    crowdSrc.start(now + 0.1);

    // 4. Layered Hand Claps across 3 seconds
    const clapLen = Math.floor(ac.sampleRate * 0.045);
    const clapCount = 44;
    for (let c = 0; c < clapCount; c++) {
      const offset = 0.15 + (c / clapCount) * 2.45 + Math.random() * 0.08;
      const clapBuf = ac.createBuffer(1, clapLen, ac.sampleRate);
      const clapData = clapBuf.getChannelData(0);
      for (let j = 0; j < clapLen; j++) {
        clapData[j] = (Math.random() * 2 - 1) * Math.exp(-j / (ac.sampleRate * 0.011));
      }
      const clapSrc = ac.createBufferSource();
      clapSrc.buffer = clapBuf;
      const clapFilter = ac.createBiquadFilter();
      clapFilter.type = 'bandpass';
      clapFilter.frequency.setValueAtTime(1150 + Math.random() * 850, now + offset);
      clapFilter.Q.setValueAtTime(1.1, now + offset);
      const clapGain = ac.createGain();
      const fadeOut = Math.max(0.18, 1 - offset / 3.0);
      clapGain.gain.setValueAtTime(vol * 0.6 * fadeOut, now + offset);
      clapSrc.connect(clapFilter);
      clapFilter.connect(clapGain);
      clapGain.connect(ac.destination);
      clapSrc.start(now + offset);
    }
  }

  function previewDuring(type, volume) {
    stopAll();
    if (type === 'none') return;
    let count = 0;
    playTick(type, volume);
    previewTimer = setInterval(() => {
      count++;
      playTick(type, volume);
      if (count >= 8) {
        stopAll();
      }
    }, 95);
  }

  function previewPost(type, volume) {
    stopAll();
    playPostSpin(type, volume);
  }

  function stopAll() {
    if (previewTimer) {
      clearInterval(previewTimer);
      previewTimer = null;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  function speakWinner(name, { cancelPrevious = true } = {}) {
    if (!('speechSynthesis' in window) || !name) return;
    if (cancelPrevious) {
      window.speechSynthesis.cancel();
    }
    const utter = new SpeechSynthesisUtterance(name);
    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('id'));
    if (idVoice) {
      utter.voice = idVoice;
      utter.lang = idVoice.lang;
    }
    utter.rate = 0.96;
    utter.pitch = 1.05;
    window.speechSynthesis.speak(utter);
  }

  return {
    unlock,
    playTick,
    playPostSpin,
    playGrandOpening,
    previewDuring,
    previewPost,
    stopAll,
    speakWinner,
  };
})();
