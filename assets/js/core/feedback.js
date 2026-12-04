const addEvent = function addEvent(message) {
    window.NuitJournal?.captureGameEvent(message);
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
    window.clearTimeout(playback.timer);
    try { window.speechSynthesis?.cancel(); } catch {}
    playback.finish(true);
};

const pickFrenchVoice = function pickFrenchVoice(speechApi) {
    const voices = speechApi.getVoices?.() || [];
    const score = (voice) => {
      const name = voice.name.toLowerCase();
      let points = voice.lang?.toLowerCase() === 'fr-fr' ? 8 : 0;
      if (/hortense|google français|google francais|amelie|amélie/.test(name)) points += 10;
      if (/neural|natural|premium|online/.test(name)) points += 5;
      if (/compact|default|desktop/.test(name)) points -= 1;
      return points;
    };
    return voices.filter((voice) => voice.lang?.toLowerCase().startsWith('fr'))
      .sort((left, right) => score(right) - score(left))[0] || null;
};

const prepareFrenchSpeech = function prepareFrenchSpeech(text) {
    return String(text || '')
      .replace(/QrX\s?16/gi, 'Q R X seize')
      .replace(/CH\s?2019/gi, 'C H deux mille dix-neuf')
      .replace(/IOT/gi, 'I O T')
      .replace(/GPS/gi, 'G P S')
      .replace(/S\.O\.S\./gi, 'S O S')
      .replace(/\s+/g, ' ')
      .trim();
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

    const spokenText = prepareFrenchSpeech(text);
    const phrases = spokenText.match(/[^.!?…]+[.!?…]?/gu)?.map((phrase) => phrase.trim()).filter(Boolean) || [spokenText];
    const speaker = String(options.speaker || 'NIA').toUpperCase();
    const voice = pickFrenchVoice(speechApi);
    const baseRate = speaker.includes('SANA') ? 0.97 : speaker.includes('YARA') || speaker.includes('IDRIS') ? 0.91 : 0.94;
    const basePitch = speaker.includes('SANA') ? 1.08 : speaker.includes('YARA') ? 0.99 : speaker.includes('IDRIS') ? 0.94 : 1.02;

    const buttonWasDisabled = options.button?.disabled ?? false;
    const lockWasInert = options.lockElement?.inert ?? false;
    const previousFocus = document.activeElement;
    let finished = false;
    let phraseIndex = 0;
    const playback = { utterance: null, timer: null, finish: null };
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
      options.statusElement.textContent = `${speaker} PARLE · VOIX FRANÇAISE, RYTHME POSÉ`;
    }
    keys.clear();
    document.body.classList.add('dialogue-speaking');

    const finish = (cancelled = false) => {
      if (finished) return;
      finished = true;
      if (activeDialoguePlayback === playback) activeDialoguePlayback = null;
      window.clearTimeout(playback.timer);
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
        : `${speaker} A TERMINÉ · TU PEUX AGIR`;
      options.onEnd?.({ spoken: true, cancelled });
      if (previousFocus?.isConnected && previousFocus !== document.body && !previousFocus.disabled) previousFocus.focus({ preventScroll: true });
    };

    playback.finish = finish;
    activeDialoguePlayback = playback;
    const speakNextPhrase = () => {
      if (finished) return;
      if (phraseIndex >= phrases.length) { finish(false); return; }
      const index = phraseIndex++;
      const utterance = new SpeechSynthesisUtterance(phrases[index]);
      utterance.lang = 'fr-FR';
      utterance.rate = Math.max(0.86, Math.min(1.02, baseRate + ((index % 3) - 1) * 0.012));
      utterance.pitch = basePitch + ((index % 2) ? 0.015 : -0.01);
      utterance.volume = 1;
      if (voice) utterance.voice = voice;
      playback.utterance = utterance;
      utterance.onend = () => {
        if (finished) return;
        if (phraseIndex >= phrases.length) finish(false);
        else playback.timer = window.setTimeout(speakNextPhrase, 150);
      };
      utterance.onerror = () => finish(false);
      try { speechApi.speak(utterance); }
      catch { finish(true); }
    };
    speakNextPhrase();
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

