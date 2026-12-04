const getDayPhase = function getDayPhase() {
    return (gameSeconds % CYCLE_SECONDS) / CYCLE_SECONDS;
};

const getSolarLevel = function getSolarLevel(phase = getDayPhase()) {
    return Math.max(0, Math.sin((phase - 0.25) * Math.PI * 2));
};

const readSensors = function readSensors(at = gameSeconds) {
    const phase = (at % CYCLE_SECONDS) / CYCLE_SECONDS;
    const solar = getSolarLevel(phase);
    const gust = Math.pow(Math.max(0, Math.sin(at / 78)), 12);
    return {
      temperature: 35.8 + 7.5 * solar + 0.65 * Math.sin(at / 170) + 0.25 * Math.sin(at / 67),
      humidity: 27 - 14 * solar + 1.25 * Math.sin(at / 230) + 0.45 * Math.sin(at / 81),
      wind: Math.max(0, 18 + 7 * solar + 3.2 * Math.sin(at / 97) + 1.4 * Math.sin(at / 37) + 28 * gust),
      groundTemp: 39.8 + 15.5 * solar + 1.2 * Math.sin(at / 129),
      solar: Math.round(solar * 100),
    };
};

const getInventoryWeight = function getInventoryWeight() {
    return Object.entries(ITEM_WEIGHTS).reduce((total, [item, kg]) => total + (inventory[item] || 0) * kg, 0);
};

const getCarryFactor = function getCarryFactor() {
    const ratio = getInventoryWeight() / INVENTORY_CAPACITY_KG;
    return clamp(1 - Math.max(0, ratio - 0.65) * 0.48, 0.68, 1);
};

const currentMissionTarget = function currentMissionTarget() {
    return missionStep < missionTargets.length ? missionTargets[missionStep] : null;
};

const currentTarget = function currentTarget() {
    return getMarketQuestTarget() || currentMissionTarget();
};

const distanceTo = function distanceTo(target) {
    return Math.hypot(target.x - player.x, target.y - player.y);
};

