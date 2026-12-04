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
    syncSoundButtons();
    if (soundOn) playTone(660, 0.07);
    saveProgress();
};

