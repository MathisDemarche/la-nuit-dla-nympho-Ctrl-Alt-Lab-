# Brancher S.L.O.T. (30 secondes)

## 1. Intégration HTML / CSS / JS
Copiez le bloc `<section id="slot-root">...</section>` de `slot-module.html` dans votre `index.html`, puis ajoutez :
- `<link rel="stylesheet" href="slot-module.css">` dans `<head>`
- `<script src="slot-module.js"></script>` en fin de `<body>`

> **Production :** vous pouvez supprimer les boutons de démo du `<footer>` (`#slot-bonus-test`, `#slot-404-test`, `#slot-ai-reset` ou le `<details>`) sans casser le script.

## 2. Envoyer la télémétrie du cockpit (Météo / Robots / Capteurs)
Émettez l'événement `cockpit:telemetry-update` (les champs partiels sont acceptés) :

```js
window.dispatchEvent(new CustomEvent('cockpit:telemetry-update', {
  detail: {
    groundTemp: 70, // ou simplement temp: 70
    airTemp: 47,
    humidity: 8,
    battery: 20,    // Batterie QrX16 (%)
    water: 40,      // Réserve d'eau (%)
    snake: true     // Alerte serpent CH2019
  }
}));
```

## 3. Réagir à un protocole validé
Écoutez `slot:protocol-applied` pour mettre à jour la carte, la batterie de `QrX16`, les réserves ou la check-list :

```js
window.addEventListener('slot:protocol-applied', (e) => {
  console.log(e.detail);
  // {
  //   protocols: ['solar', 'shade', 'radar'],
  //   labels: ['Solaire', 'Abri', 'Radar'],
  //   survivalScore: 86,
  //   status: 'jackpot', // 'jackpot' | 'ok' (un résultat bust ne peut pas être appliqué)
  //   volatility: 'prudent',
  //   reward: { energy: 3, water: 1 },
  //   isDoubled: false,
  //   tokens: { en: 10, wa: 9 },
  //   timestamp: 1733260000000
  // }
});
```

Dans Mission Namib, les gains sont convertis en ressources du raid : 1 jeton Énergie vaut +3% de batterie QrX16 et 1 jeton Eau vaut +2% de réserve. Un échec au « Quitte ou Double » annule le protocole, coûte 10% de batterie et 8% d’eau, et remet la série à zéro. Les jetons restent fictifs, sans argent réel, et leur solde est sauvegardé localement.

Une recharge de trois jetons Énergie demande 5% de batterie QrX16. L’hôte doit répondre de manière synchrone à `slot:solar-recharge-request` en positionnant `event.detail.accepted` :

```js
window.addEventListener('slot:solar-recharge-request', (event) => {
  if (battery >= 5) {
    battery -= 5;
    event.detail.accepted = true;
  }
});
```

Le résultat du pari est publié dans `slot:gamble-result` (`{ won, winChance, status, timestamp }`).

## 4. Vigilance QG (Star Command)
Écoutez le résultat du contrôle de vigilance :

```js
window.addEventListener('slot:vigilance-result', (e) => {
  // e.detail => { ok: true, ms: 640, rewarded: true }
});
```

## 5. Page / Modale 404 thématisée (« Mirage du Namib »)
Quatre façons de la déclencher :
- Appel direct : `window.SLOT.show404()`
- Événement routeur : `window.dispatchEvent(new CustomEvent('cockpit:route-not-found'))`
- URL automatique : `#404` ou `?404`

## 6. IA adaptative & branchement LLM (facultatif)
- **Par défaut** : le module utilise son IA locale adaptative (score logistique, valeurs de récompense par symbole mises à jour par renforcement simplifié et sauvegardées dans `localStorage`, puis Croupier IA).
- **Inspecter / réinitialiser l'IA** : `window.SLOT.getAIProfile()` et `window.SLOT.resetAIProfile()`.
- **Brancher un LLM externe** : définissez `window.SLOT_LLM_ENDPOINT = 'https://votre-api/analyze'` (POST JSON). Réponse attendue : `{ score, text, title?, advice? }`. Le statut (`jackpot`/`ok`/`bust`) est recalculé automatiquement.

## 7. Thème CSS
Le CSS est isolé sous `.slot-*`. Pour l'harmoniser avec votre cockpit, définissez sur `:root` :
- `--cockpit-bg`
- `--cockpit-accent`
- `--cockpit-danger`
- `--cockpit-text`

## 8. Bonus & raccourcis
- **Clavier** : `Espace` (simuler), `1`/`2`/`3` (verrouiller `HOLD`), `Échap` (fermer la 404).
- **Easter egg Vegas** : tapez `allin` au clavier ou cliquez 5 fois sur le titre `S.L.O.T.`.
