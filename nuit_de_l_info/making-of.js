(() => {
  const GAME_SAVE_KEY = 'namib-raid-save-v2';
  const JOURNAL_KEY = 'nuit-info-making-of-v1';
  const GAME_EVENTS = [
    [/CONTRAT ACCEPTÉ/i, 'Nouveau contrat accepté', 'win'],
    [/QUÊTE TERMINÉE|MISSION ACCOMPLIE|MISSION TERMINÉE|AMARA SECOURUE/i, 'Une étape importante est accomplie', 'win'],
    [/RÉSEAU CH2019 RECONSTRUIT|BALISE .*SYNCHRONISÉE/i, 'Le réseau CH2019 progresse', 'signal'],
    [/SANA · .*RECALIBRÉE|CACHE DE SECOURS/i, 'Une branche secondaire avance', 'signal'],
    [/Paquetage vérifié|Panneaux solaires entretenus|CH2019 confirme|Relais de crête réaligné|Prélèvement enregistré|Plan de retour validé|SOS .*décodé|Archive du Temple|Balises CH2019 triangulées|Fenêtre météo calculée|Relais de crête rétabli|Amara secourue/i, 'Le journal du raid reçoit un nouveau signal', 'signal'],
  ];

  const readJournal = () => {
    try {
      const entries = JSON.parse(localStorage.getItem(JOURNAL_KEY) || '[]');
      return Array.isArray(entries) ? entries.filter((entry) => typeof entry?.title === 'string' && Number.isFinite(Number(entry.at))).slice(0, 20) : [];
    } catch { return []; }
  };

  const renderJournal = () => {
    const list = document.getElementById('journal-events');
    if (!list) return;
    const entries = readJournal();
    document.getElementById('journal-event-count').textContent = String(entries.length).padStart(2, '0');
    if (!entries.length) {
      const empty = document.createElement('li');
      empty.className = 'journal-empty';
      empty.textContent = 'Aucune transmission pour l’instant. Lance le raid : les contrats, succès et balises apparaîtront ici.';
      list.replaceChildren(empty);
      return;
    }
    list.replaceChildren(...entries.slice(0, 8).map((entry) => {
      const item = document.createElement('li');
      const time = document.createElement('time');
      const date = new Date(entry.at);
      time.dateTime = date.toISOString();
      time.textContent = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(date);
      const copy = document.createElement('span');
      copy.textContent = `${entry.title} · ${entry.detail}`;
      item.append(time, copy);
      item.classList.add(`journal-event-${entry.kind || 'signal'}`);
      return item;
    }));
  };

  const record = (title, detail, kind = 'signal', id = '') => {
    const entries = readJournal();
    const now = Date.now();
    if (id && entries.some((entry) => entry.id === id)) return;
    const cleanDetail = String(detail || '').replace(/\s+/g, ' ').trim().slice(0, 180);
    const previous = entries[0];
    if (!id && previous?.title === title && previous?.detail === cleanDetail && now - previous.at < 45000) return;
    entries.unshift({ id, title: String(title).slice(0, 90), detail: cleanDetail, kind, at: now });
    try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(entries.slice(0, 20))); } catch { /* The story remains visible if local storage is unavailable. */ }
    renderJournal();
    refreshProgress();
  };

  const captureGameEvent = (message) => {
    const text = String(message || '');
    const match = GAME_EVENTS.find(([pattern]) => pattern.test(text));
    if (!match) return;
    const kind = match[2];
    const title = kind === 'win' ? match[1] : match[1];
    record(title, text, kind);
  };

  const refreshProgress = () => {
    let save = null;
    try { save = JSON.parse(localStorage.getItem(GAME_SAVE_KEY) || 'null'); } catch { /* Use an empty progress state. */ }
    const step = Math.max(0, Math.min(12, Math.trunc(Number(save?.missionStep) || 0)));
    const contracts = Array.isArray(save?.marketQuestProgress) ? save.marketQuestProgress.filter((value) => Number(value) === 3).length : 0;
    const beacons = Array.isArray(save?.iotStationsScanned) ? save.iotStationsScanned.filter(Boolean).length : 0;
    const progressTrack = document.querySelector('.journal-progress-track');
    if (progressTrack) progressTrack.setAttribute('aria-valuenow', String(step));
    const bar = document.getElementById('journal-mission-bar');
    if (bar) bar.style.width = `${(step / 12) * 100}%`;
    const missionCount = document.getElementById('journal-mission-count');
    if (missionCount) missionCount.textContent = `${step} / 12`;
    const missionCopy = document.getElementById('journal-mission-copy');
    if (missionCopy) missionCopy.textContent = save
      ? step >= 12 ? 'Raid terminé sur ce navigateur · Amara est rentrée.' : `Étapes jouées sur ce navigateur · ${step ? 'le prochain objectif attend sur la tablette.' : 'le raid est prêt à démarrer.'}`
      : 'Aucune étape jouée sur ce navigateur · la démo est prête.';
    const contractCount = document.getElementById('journal-contract-count');
    if (contractCount) contractCount.textContent = `${contracts} / 2`;
    const beaconCount = document.getElementById('journal-beacon-count');
    if (beaconCount) beaconCount.textContent = `${beacons} / 3`;
    return { save, step, contracts, beacons };
  };

  const postText = () => {
    const { step, contracts, beacons } = refreshProgress();
    return `À 19:45, notre premier fichier était vide. À l’aube, Mission Namib est devenue une expédition jouable : 12 étapes, 2 contrats d’oasis, le rover QrX16 et les balises CH2019.\n\nCette nuit, on a aussi repris ce qui ne marchait pas : vue du jeu absente, carte bloquée, objectifs difficiles à lire. Les retours nous ont fait avancer.\n\nProgression jouée ici : ${step}/12 étapes · ${contracts}/2 contrats · ${beacons}/3 balises.\n\nLe journal garde les transmissions localement; rien n’est publié sans action. #NuitDeLInfo #MakingOf\n${location.href.split('#')[0]}\n`;
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed'; field.style.opacity = '0';
      document.body.appendChild(field); field.select();
      const copied = document.execCommand('copy');
      field.remove();
      return copied;
    }
  };

  const exportMarkdown = () => {
    const { step, contracts, beacons } = refreshProgress();
    const fixedTimeline = [...document.querySelectorAll('.journal-entry')].map((entry) => {
      const [date, heading, body, marker] = [entry.querySelector('time')?.textContent, entry.querySelector('h4')?.textContent, entry.querySelector('p')?.textContent, entry.querySelector('i')?.textContent].filter(Boolean);
      return `### ${date || 'Événement'} — ${heading || ''}\n\n${body || ''}${marker ? `\n\n_${marker}_` : ''}`;
    });
    const liveEntries = readJournal().slice().reverse().map((entry) => {
      const time = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(entry.at));
      return `- ${time} — **${entry.title}** : ${entry.detail}`;
    });
    const report = `# Making-of — Mission Namib\n\n> À 19:45, notre premier fichier était vide. À l’aube, le désert répond.\n\n## État de la démo\n\n- Raid parcouru ici : ${step}/12 étapes\n- Contrats d’oasis terminés : ${contracts}/2\n- Balises synchronisées : ${beacons}/3\n- Archives : huit photos et deux vidéos\n\n## Le fil de la nuit\n\n${fixedTimeline.join('\n\n')}\n\n## Transmissions locales du raid\n\n${liveEntries.length ? liveEntries.join('\n') : '_Aucune transmission jouée sur cet appareil._'}\n\n---\n\nGénéré depuis le site Mission Namib. Les événements locaux ne sont pas envoyés automatiquement.\n`;
    const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'making-of-mission-namib.md'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    document.getElementById('journal-feedback').textContent = 'Journal Markdown téléchargé · prêt à joindre à la restitution.';
  };

  const updateClock = () => {
    const clock = document.getElementById('journal-clock');
    if (clock) {
      const now = new Date();
      clock.dateTime = now.toISOString();
      clock.textContent = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(now).toUpperCase();
    }
  };

  const memories = {
    start: { time: '03 DÉC · 19:45', kicker: 'AVANT LE DÉPART', title: 'Tout commence par un fichier vide.', copy: 'Le premier commit ne contient presque rien. La nuit est devant nous, l’expédition n’existe encore que dans nos têtes.', next: 'LE PREMIER SOUVENIR', count: '01 / 06' },
    team: { time: 'PHOTO DE LA NUIT', kicker: 'L\u2019EQUIPE AU COMPLET', title: 'Le compte \u00e0 rebours devient notre d\u00e9cor.', copy: 'Une photo de groupe devant la projection garde la trace de l\u2019equipe reunie pendant la Nuit de l\u2019Info.', image: 'nuit_de_l_info/making-of-equipe-compte-a-rebours.jpg', alt: 'Six membres de l\u2019equipe posent devant le compte a rebours projete dans la salle.', caption: 'L\u2019EQUIPE \u00b7 LE TEMPS TOURNE', next: 'LES HEURES FILENT', count: '02 / 06' },
    bug: { time: '04 DÉC · 02:33', kicker: 'LE PREMIER SIGNE DE VIE', title: 'Le désert apparaît sur l’écran.', copy: 'Une photo de l’écran garde la trace du prototype en chantier. À cette heure-là, chaque détail compte : la carte, le rover, et le premier trajet qui répond.', image: 'nuit_de_l_info/20261204_023354.jpg', alt: 'Écran de développement photographié au milieu de la nuit.', caption: '02:33 · LE PROTOTYPE SORT DU TERMINAL', next: 'LE MONDE DEVIENT JOUABLE', count: '03 / 06' },
    world: { time: '04 DÉC · 03:36', kicker: 'PREMIÈRE VICTOIRE', title: 'QrX16 a enfin un monde à parcourir.', copy: 'Le projet passe du fichier vide à une expédition jouable : vue de dessus, personnage, rover, terrain et premiers protocoles. Le désert cesse d’être une maquette.', image: 'nuit_de_l_info/table-de-nuit.svg', alt: 'Illustration de l’équipe qui construit la mission dans le désert.', caption: '03:36 · LE PREMIER MONDE PREND VIE', next: 'RENCONTRER LES GENS DU DÉSERT', count: '04 / 06' },
    oasis: { time: 'PHOTO DE LA NUIT', kicker: 'LE TEMPS CONTINUE', title: 'Une pause, les yeux sur le chrono.', copy: 'Le compteur projete rappelle que la nuit avance pendant que le projet prend forme.', image: 'nuit_de_l_info/making-of-equipe-projection.jpg', alt: 'L\u2019equipe pose devant l\u2019ecran de projection et le compte a rebours de la Nuit de l\u2019Info.', caption: 'LE COMPTE A REBOURS \u00b7 LA NUIT CONTINUE', next: 'UN INSTANT ENTRE DEUX ITERATIONS', count: '05 / 06' },
    feedback: { time: 'PHOTO DE LA NUIT', kicker: 'UN INSTANT ENTRE DEUX ITERATIONS', title: 'Le making-of, c\u2019est aussi les visages.', copy: 'Un membre de l\u2019equipe designe le compte a rebours projete derriere lui, au milieu de la session de travail.', image: 'nuit_de_l_info/making-of-portrait-compte-a-rebours.jpg', alt: 'Un membre de l\u2019equipe pointe le compte a rebours projete sur le mur.', caption: 'LE CHRONO \u00b7 AU MILIEU DE LA SESSION', next: 'REVENIR AU DEPART', count: '06 / 06' },
  };
  const memoryPins = [...document.querySelectorAll('.journal-pin')];
  const showMemory = (key) => {
    const memory = memories[key];
    if (!memory) return;
    const card = document.querySelector('.journal-memory');
    card?.classList.remove('is-arriving');
    if (card) void card.offsetWidth;
    card?.classList.add('is-arriving');
    memoryPins.forEach((pin) => {
      const selected = pin.dataset.memory === key;
      pin.classList.toggle('is-selected', selected);
      pin.setAttribute('aria-pressed', String(selected));
    });
    document.getElementById('journal-memory-index').textContent = `REPÈRE ${memory.count}`;
    document.getElementById('journal-memory-time').textContent = memory.time;
    document.getElementById('journal-memory-kicker').textContent = memory.kicker;
    document.getElementById('journal-memory-title').textContent = memory.title;
    document.getElementById('journal-memory-copy').textContent = memory.copy;
    document.getElementById('journal-memory-next').textContent = memory.next;
    const media = document.getElementById('journal-memory-media');
    if (memory.image) {
      const image = document.getElementById('journal-memory-image');
      image.src = memory.image;
      image.alt = memory.alt;
      document.getElementById('journal-memory-caption').textContent = memory.caption;
      media.hidden = false;
    } else media.hidden = true;
  };
  memoryPins.forEach((pin, index) => {
    pin.setAttribute('aria-pressed', String(index === 0));
    pin.setAttribute('aria-label', `Repère ${index + 1} : ${pin.querySelector('span')?.textContent || 'souvenir'}`);
    pin.addEventListener('click', () => showMemory(pin.dataset.memory));
    pin.addEventListener('keydown', (event) => {
      if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)) return;
      event.preventDefault();
      const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
      memoryPins[(index + delta + memoryPins.length) % memoryPins.length]?.focus();
    });
  });
  if (memoryPins.length) showMemory(memoryPins[0].dataset.memory);

  window.NuitJournal = { record, captureGameEvent };
  document.getElementById('journal-share')?.addEventListener('click', async () => {
    const text = postText();
    const feedback = document.getElementById('journal-feedback');
    if (navigator.share) {
      try { await navigator.share({ title: 'Making-of · Mission Namib', text }); feedback.textContent = 'Récit partagé.'; }
      catch (error) {
        if (error?.name === 'AbortError') feedback.textContent = 'Partage annulé · le journal reste sur cette page.';
        else feedback.textContent = await copyText(text) ? 'Menu de partage indisponible · texte copié.' : 'Le partage a échoué · le journal reste sur cette page.';
      }
      return;
    }
    feedback.textContent = await copyText(text) ? 'Texte copié · colle-le sur le réseau de ton choix.' : 'La copie a échoué · sélectionne le texte depuis le journal.';
  });
  document.getElementById('journal-export')?.addEventListener('click', exportMarkdown);
  window.addEventListener('storage', (event) => { if (event.key === GAME_SAVE_KEY || event.key === JOURNAL_KEY) { refreshProgress(); renderJournal(); } });
  window.addEventListener('error', (event) => record('Une erreur a interrompu le prototype', String(event.message || 'Erreur JavaScript'), 'low'));
  window.addEventListener('unhandledrejection', (event) => record('Une promesse a échoué', String(event.reason?.message || event.reason || 'Erreur asynchrone'), 'low'));
  renderJournal(); refreshProgress(); updateClock();
  window.setInterval(() => { refreshProgress(); updateClock(); }, 5000);
})();
