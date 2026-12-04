let activeTempleChallenge = null;

const openTempleLaser = function openTempleLaser(temple, storyObjective = false) {
    const modal = $('temple-laser-modal');
    const frame = $('temple-laser-frame');
    activeTempleChallenge = { id: temple.id, step: missionStep, storyObjective };
    $('temple-laser-kicker').textContent = `${temple.id} · DÉDALE DU NAMIB 3D · MODE SOLO`;
    $('temple-laser-title').textContent = temple.name;
    $('temple-laser-description').textContent = storyObjective
      ? 'Traverse le dédale, atteins le toit et rejoins QrX16 pour valider cette étape.'
      : 'Épreuve d’entraînement · termine l’extraction pour inscrire ton run au classement.';
    frame.title = `Épreuve solo du ${temple.name}`;

    const url = new URL('/lazergame/', window.location.origin);
    url.searchParams.set('embedded', '1');
    url.searchParams.set('temple', temple.id);
    frame.src = `${url.pathname}${url.search}`;
    modal.hidden = false;
    $('temple-laser-close').focus();
};

const closeTempleLaser = function closeTempleLaser() {
    const modal = $('temple-laser-modal');
    if (modal.hidden) return;
    modal.hidden = true;
    $('temple-laser-frame').src = 'about:blank';
    activeTempleChallenge = null;
    saveProgress();
    $('world-stage').focus();
};

window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin || event.source !== $('temple-laser-frame').contentWindow) return;
    const result = event.data;
    const challenge = activeTempleChallenge;
    if (!challenge || !result || result.type !== 'namib:temple-laser-result') return;
    if (result.templeId !== challenge.id || result.outcome !== 'extracted') return;

    closeTempleLaser();
    const target = currentTarget();
    const isCurrentStoryStep = challenge.storyObjective
      && missionStep === challenge.step
      && target
      && target.id === challenge.id;
    if (isCurrentStoryStep) {
      questState = { step: challenge.step, started: true, completed: false, returnChoice: 'rover' };
      showQuestSuccess();
      return;
    }
    showToast(`EXTRACTION VALIDÉE · ${challenge.id} ajouté au classement CH2019.`, 3200);
});

$('temple-laser-close').addEventListener('click', closeTempleLaser);
$('temple-laser-modal').addEventListener('click', (event) => {
  if (event.target.closest('[data-temple-close]')) closeTempleLaser();
});
