(() => {
  const rows = document.getElementById('leaderboard-rows');
  const status = document.getElementById('leaderboard-status');
  const tabs = [...document.querySelectorAll('[data-rank]')];
  let entries = [];
  let criterion = 'score';

  const formatDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit' }).format(date);
  };

  function sortedEntries() {
    return [...entries].sort((a, b) => {
      if (criterion === 'doors') return b.doors - a.doors || b.score - a.score;
      if (criterion === 'clicks') return a.clicks - b.clicks || b.score - a.score;
      if (criterion === 'time') return a.time - b.time || b.score - a.score;
      return b.score - a.score;
    });
  }

  function render() {
    rows.replaceChildren();
    const visible = sortedEntries().slice(0, 50);
    if (!visible.length) {
      const empty = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 7;
      cell.textContent = 'Aucun raid enregistré pour le moment.';
      empty.appendChild(cell);
      rows.appendChild(empty);
      return;
    }

    visible.forEach((entry, index) => {
      const row = document.createElement('tr');
      const values = [
        { text: `#${String(index + 1).padStart(2, '0')}`, className: 'lb-rank' },
        { text: entry.name, className: 'lb-name', title: formatDate(entry.date) },
        { text: `${entry.score.toLocaleString('fr-FR')} pts`, className: 'lb-score' },
        { text: String(entry.doors), className: '' },
        { text: String(entry.clicks), className: '' },
        { text: `${Number(entry.time).toFixed(1)} s`, className: '' },
        { text: entry.extracted ? 'EXTRACTION' : 'RUN', className: `lb-result ${entry.extracted ? 'is-success' : 'is-failed'}` },
      ];
      values.forEach((value) => {
        const cell = document.createElement('td');
        cell.textContent = value.text;
        if (value.className) cell.className = value.className;
        if (value.title) cell.title = value.title;
        row.appendChild(cell);
      });
      rows.appendChild(row);
    });
  }

  async function refresh() {
    try {
      const response = await fetch('/api/leaderboard', { cache: 'no-store' });
      if (!response.ok) throw new Error('Classement indisponible');
      const data = await response.json();
      entries = Array.isArray(data.entries) ? data.entries : [];
      render();
      status.textContent = `${entries.length} run${entries.length === 1 ? '' : 's'} dans l’archive · actualisation ${new Date().toLocaleTimeString('fr-FR')}`;
    } catch (error) {
      try {
        const local = JSON.parse(localStorage.getItem('namib_dedale_3d_rankings_v4') || '[]');
        entries = Array.isArray(local) ? local : [];
      } catch { entries = []; }
      render();
      status.textContent = entries.length
        ? 'Serveur injoignable · affichage des scores enregistrés sur cet appareil.'
        : 'Serveur de classement injoignable. Réessaie quand la liaison CH2019 sera disponible.';
    }
  }

  tabs.forEach((tab) => tab.addEventListener('click', () => {
    criterion = tab.dataset.rank;
    tabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
    });
    render();
  }));

  refresh();
  window.setInterval(() => { if (!document.hidden) refresh(); }, 30_000);
})();
