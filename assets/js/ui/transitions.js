const pendingWindowClosures = new WeakMap();
const entryAnimationVersions = new WeakMap();

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const animateEntry = (element, className) => {
  if (prefersReducedMotion()) return;

  const version = (entryAnimationVersions.get(element) || 0) + 1;
  entryAnimationVersions.set(element, version);
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);

  const clearEntry = (event) => {
    if (event.target !== element) return;
    element.removeEventListener('animationend', clearEntry);
    if (entryAnimationVersions.get(element) === version) element.classList.remove(className);
  };
  element.addEventListener('animationend', clearEntry);
};

const clearWindowClosure = (element) => {
  const pending = pendingWindowClosures.get(element);
  if (!pending) return;
  clearTimeout(pending.timer);
  element.removeEventListener('animationend', pending.finish);
  pendingWindowClosures.delete(element);
};

const showAnimated = (element) => {
  clearWindowClosure(element);
  element.classList.remove('window-leaving');
  element.hidden = false;
  animateEntry(element, 'window-entering');
};

const hideAnimated = (element) => {
  if (element.hidden || element.classList.contains('window-leaving')) return;
  clearWindowClosure(element);
  element.classList.remove('window-entering');

  if (prefersReducedMotion()) {
    element.hidden = true;
    return;
  }

  element.classList.add('window-leaving');
  const finish = (event) => {
    if (event && (event.target !== element || event.animationName !== 'window-fade-out')) return;
    if (!element.classList.contains('window-leaving')) return;
    element.hidden = true;
    element.classList.remove('window-leaving');
    clearWindowClosure(element);
  };
  const timer = window.setTimeout(() => finish(), 260);
  pendingWindowClosures.set(element, { timer, finish });
  element.addEventListener('animationend', finish);
};
