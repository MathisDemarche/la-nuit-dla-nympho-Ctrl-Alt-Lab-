const addEvent = function addEvent(message) {
    const totalMinutes = Math.floor((getDayPhase() * 24 * 60) % (24 * 60));
    const time = `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`;
    events.unshift({ time, message });
    events.splice(7);
    const list = $('event-log');
    list.replaceChildren(...events.map((event) => {
      const item = document.createElement('li');
      const stamp = document.createElement('time');
      stamp.textContent = event.time;
      item.append(stamp, ` ${event.message}`);
      return item;
    }));
};

const showToast = function showToast(message, duration = 2600) {
    toastText = message;
    toastUntil = performance.now() + duration;
    $('toast').textContent = message;
    $('toast').hidden = false;
};

let activeDialoguePlayback = null;

const stopDialogueSpeech = function stopDialogueSpeech() {
    const playback = activeDialoguePlayback;
    if (!playback) return;
    activeDialoguePlayback = null;
    try { window.speechSynthesis?.cancel(); } catch {}
    playback.finish(true);
};

const speakDialogue = function speakDialogue(text, options = {}) {
    stopDialogueSpeech();
    const speechApi = window.speechSynthesis;
    if (!soundOn || !speechApi || typeof window.SpeechSynthesisUtterance !== 'function') {
      if (options.statusElement) {
        options.statusElement.hidden = false;
        options.statusElement.textContent = soundOn ? 'LECTURE VOCALE INDISPONIBLE · DIALOGUE AFFICHÉ' : 'SON COUPÉ · DIALOGUE AFFICHÉ';
      }
      options.onEnd?.({ spoken: false, cancelled: false });
      return false;
    }

    const utterance = new SpeechSynthesisUtterance(String(text || ''));
    utterance.lang = 'fr-FR';
    utterance.rate = 0.94;
    utterance.pitch = 1.02;
    utterance.volume = 0.88;
    const frenchVoice = speechApi.getVoices?.().find((voice) => voice.lang?.toLowerCase().startsWith('fr'));
    if (frenchVoice) utterance.voice = frenchVoice;

    const buttonWasDisabled = options.button?.disabled ?? false;
    const lockWasInert = options.lockElement?.inert ?? false;
    const previousFocus = document.activeElement;
    let finished = false;
    if (options.button) {
      options.button.disabled = true;
      options.button.setAttribute('aria-busy', 'true');
    }
    if (options.lockElement) {
      options.lockElement.inert = true;
      options.lockElement.classList.add('dialogue-locked');
      options.lockElement.setAttribute('aria-busy', 'true');
    }
    if (options.statusElement) {
      options.statusElement.hidden = false;
      options.statusElement.textContent = `${options.speaker || 'NIA'} PARLE · ÉCOUTE JUSQU’À LA FIN`;
    }
    keys.clear();
    document.body.classList.add('dialogue-speaking');

    const finish = (cancelled = false) => {
      if (finished) return;
      finished = true;
      if (activeDialoguePlayback?.utterance === utterance) activeDialoguePlayback = null;
      keys.clear();
      document.body.classList.remove('dialogue-speaking');
      if (options.button) {
        options.button.disabled = buttonWasDisabled;
        options.button.removeAttribute('aria-busy');
      }
      if (options.lockElement) {
        options.lockElement.inert = lockWasInert;
        options.lockElement.classList.remove('dialogue-locked');
        options.lockElement.removeAttribute('aria-busy');
      }
      if (options.statusElement) options.statusElement.textContent = cancelled
        ? soundOn ? 'LECTURE INTERROMPUE · TU PEUX RÉÉCOUTER' : 'SON COUPÉ · DIALOGUE AFFICHÉ'
        : `${options.speaker || 'NIA'} A TERMINÉ · TU PEUX AGIR`;
      options.onEnd?.({ spoken: true, cancelled });
      if (previousFocus?.isConnected && previousFocus !== document.body && !previousFocus.disabled) previousFocus.focus({ preventScroll: true });
    };

    activeDialoguePlayback = { utterance, finish };
    utterance.onend = () => finish(false);
    utterance.onerror = () => finish(false);
    try { speechApi.speak(utterance); }
    catch { finish(true); return false; }
    return true;
};

const playTone = function playTone(frequency = 640, duration = 0.09, type = 'sine') {
    if (!soundOn) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    audioContext ??= new AudioCtor();
    if (audioContext.state === 'suspended') audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.055, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
};

const unlockAudio = function unlockAudio() {
    if (!soundOn) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    audioContext ??= new AudioCtor();
    if (audioContext.state === 'suspended') audioContext.resume();
};

const toggleSound = function toggleSound() {
    soundOn = !soundOn;
    if (!soundOn) stopDialogueSpeech();
    syncSoundButtons();
    if (soundOn) playTone(660, 0.07);
    saveProgress();
};

