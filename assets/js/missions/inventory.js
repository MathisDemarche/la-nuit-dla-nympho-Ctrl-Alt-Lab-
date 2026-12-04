const updateResources = function updateResources() {
    for (const [name, value] of Object.entries(resources)) {
      const rounded = Math.round(value);
      if (renderedResources[name] !== rounded) {
        $(`${name}-value`).textContent = `${rounded}%`;
        $(`${name}-bar`).style.width = `${clamp(value, 0, 100)}%`;
        $(`${name}-bar`).parentElement.setAttribute('aria-valuenow', String(rounded));
        renderedResources[name] = rounded;
      }
      const vital = $(`vital-${name}`);
      vital.classList.toggle('low', value < 32 && value >= 16);
      vital.classList.toggle('critical', value < 16);
    }
    renderInventory();
};

const renderInventory = function renderInventory() {
    const config = [
      ['medical', 'health', 25, 'item-medical-count'],
      ['water', 'water', 20, 'item-water-count'],
      ['battery', 'battery', 25, 'item-battery-count'],
    ];
    config.forEach(([item, resource, amount, countId]) => {
      const count = $(countId);
      if (!count) return;
      count.textContent = String(inventory[item]);
      const button = document.querySelector(`[data-use-item="${item}"]`);
      button.disabled = inventory[item] <= 0 || resources[resource] >= 100;
    });
    const sealCount = $('item-seal-count');
    if (sealCount) sealCount.textContent = String(inventory.seal || 0);
    const weight = getInventoryWeight();
    const ratio = weight / INVENTORY_CAPACITY_KG;
    $('inventory-weight-text').textContent = `${weight.toFixed(1)} / ${INVENTORY_CAPACITY_KG} kg`;
    $('inventory-weight').setAttribute('aria-valuenow', weight.toFixed(1));
    $('inventory-weight-bar').style.width = `${clamp(ratio * 100, 0, 100)}%`;
    $('inventory-weight').classList.toggle('overloaded', ratio > 1);
    $('inventory-weight-note').textContent = ratio > 1
      ? `SAC SURCHARGÉ · +${(weight - INVENTORY_CAPACITY_KG).toFixed(1)} kg · déplacement ralenti`
      : ratio >= 0.75 ? 'SAC LOURD · consomme davantage en marche' : 'CHARGE CONFORTABLE · 12 kg conseillés';
};

const useInventoryItem = function useInventoryItem(item) {
    const effect = { medical: ['health', 25, 'Trousse utilisée · +25% forme.'], water: ['water', 20, 'Gourde utilisée · +20% eau.'], battery: ['battery', 25, 'Cellule installée · +25% batterie QrX16.'] }[item];
    if (!effect || inventory[item] <= 0 || resources[effect[0]] >= 100) {
      $('inventory-feedback').textContent = 'Objet indisponible ou jauge déjà pleine.';
      return;
    }
    inventory[item] -= 1;
    resources[effect[0]] = Math.min(100, resources[effect[0]] + effect[1]);
    $('inventory-feedback').textContent = effect[2];
    addEvent(`INVENTAIRE · ${effect[2]}`);
    updateResources(); updateTelemetry(); saveProgress();
    playTone(680, .08);
};

