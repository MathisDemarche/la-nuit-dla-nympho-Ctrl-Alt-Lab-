const openTabletPage = function openTabletPage(pageName) {
    const screen = $('tablet-screen');
    if (screen.hidden || screen.classList.contains('window-leaving')) {
      showAnimated(screen);
      $('tablet-dock').classList.add('open');
      $('tablet-toggle').setAttribute('aria-expanded', 'true');
      $('tablet-toggle').innerHTML = 'RÉDUIRE <span>↘</span>';
      playTone(520, 0.05);
    }
    document.querySelectorAll('[data-tab]').forEach((tab) => {
      const selected = tab.dataset.tab === pageName;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    document.querySelectorAll('[data-page]').forEach((page) => {
      page.hidden = page.dataset.page !== pageName;
      if (!page.hidden) animateEntry(page, 'tab-entering');
    });
    if (pageName === 'map') requestAnimationFrame(() => { drawMiniMap(); drawMiniMap(previewMapCanvas, previewMapContext); });
    if (pageName === 'telemetry') requestAnimationFrame(() => { try { drawTelemetryChart(); } catch (error) { console.warn('CH2019 · graphique temporairement indisponible.', error); } });
};
  $('tablet-nav').addEventListener('click', () => openTabletPage('map'));

  window.addEventListener('slot:solar-recharge-request', (event) => {
    if (resources.battery < 5) {
      event.detail.accepted = false;
      showToast('QrX16 doit avoir au moins 5% de batterie pour recharger les jetons.', 3200);
      return;
    }
    resources.battery -= 5;
    event.detail.accepted = true;
    addEvent('S.L.O.T. · recharge solaire · −5% batterie QrX16 · +3 jetons fictifs.');
    updateResources();
    updateTelemetry();
    showToast('RECHARGE SOLAIRE · −5% batterie QrX16 · +3 jetons S.L.O.T.', 3200);
    saveProgress();
  });

  window.addEventListener('slot:protocol-applied', (event) => {
    const reward = event.detail?.reward || {};
    const batteryBefore = resources.battery;
    const waterBefore = resources.water;
    resources.battery = clamp(resources.battery + (Number(reward.energy) || 0) * 3, 0, 100);
    resources.water = clamp(resources.water + (Number(reward.water) || 0) * 2, 0, 100);
    const batteryDelta = Math.round(resources.battery - batteryBefore);
    const waterDelta = Math.round(resources.water - waterBefore);
    const changes = [
      batteryDelta ? `batterie ${batteryDelta > 0 ? '+' : ''}${batteryDelta}%` : '',
      waterDelta ? `eau ${waterDelta > 0 ? '+' : ''}${waterDelta}%` : '',
    ].filter(Boolean);
    const protocolNames = Array.isArray(event.detail?.labels) ? event.detail.labels.join(' · ') : 'protocole terrain';
    const result = event.detail?.status === 'jackpot' ? 'JACKPOT' : 'PROTOCOLE VALIDÉ';
    addEvent(`S.L.O.T. · ${protocolNames} · ${result}${changes.length ? ` · ${changes.join(' / ')}` : ''}.`);
    updateResources();
    updateTelemetry();
    updateMissionHud();
    showToast(changes.length ? `S.L.O.T. · ${changes.join(' · ')} synchronisés au cockpit.` : 'S.L.O.T. · protocole transmis au cockpit.', 3200);
    saveProgress();
  });

  window.addEventListener('slot:gamble-result', (event) => {
    if (event.detail?.won !== false) return;
    resources.battery = Math.max(0, resources.battery - 18);
    resources.water = Math.max(0, resources.water - 12);
    addEvent('S.L.O.T. · Quitte ou Double perdu · −18% batterie · −12% eau · protocole perdu, sans argent réel.');
    updateResources();
    updateTelemetry();
    showToast('PARI PERDU · protocole annulé · −18% batterie · −12% eau.', 3600);
    saveProgress();
  });

  window.addEventListener('slot:vigilance-result', (event) => {
    if (!event.detail?.ok) {
      addEvent('STAR COMMAND · signal de vigilance manqué · le QG conserve le suivi radio.');
      showToast('STAR COMMAND · signal manqué, liaison QG maintenue.', 3000);
      saveProgress();
      return;
    }
    if (event.detail.rewarded) {
      resources.health = Math.min(100, resources.health + 2);
      missionScore += 5;
      updateResources();
      updateMissionHud();
      addEvent(`STAR COMMAND · réflexe validé en ${event.detail.ms} ms · +2% forme · +5 pts.`);
      showToast(`RÉFLEXE VALIDÉ · ${event.detail.ms} ms · +2% forme · +5 pts.`, 3200);
      saveProgress();
    } else {
      addEvent(`STAR COMMAND · vigilance confirmée en ${event.detail.ms} ms.`);
      showToast(`STAR COMMAND · ${event.detail.ms} ms, vigilance confirmée.`, 2600);
    }
  });

  $('tablet-toggle').addEventListener('click', () => {
    const screen = $('tablet-screen');
    if (screen.hidden || screen.classList.contains('window-leaving')) {
      openTabletPage('map');
      return;
    }
    hideAnimated(screen);
    $('tablet-dock').classList.remove('open');
    $('tablet-toggle').setAttribute('aria-expanded', 'false');
    $('tablet-toggle').innerHTML = 'CARTE <span>↗</span>';
  });

  document.querySelectorAll('[data-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      openTabletPage(button.dataset.tab);
    });
    button.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const tabs = [...document.querySelectorAll('[data-tab]')];
      const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1;
      const next = tabs[(tabs.indexOf(button) + direction + tabs.length) % tabs.length];
      openTabletPage(next.dataset.tab);
      next.focus();
    });
  });

