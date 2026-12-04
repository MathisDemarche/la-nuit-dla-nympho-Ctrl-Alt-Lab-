# Dédale du Namib 3D

Le Dédale est intégré à Mission Namib. Depuis son menu, on choisit une partie solo, un duo local à deux joueurs sur le même clavier, ou le mode spectateur pour observer les parties en ligne actives et choisir le pilote suivi. Les parties du mode histoire dans les temples T1 et T2 restent forcées en solo. Le classement partagé reste disponible dans le jeu et sur `/leaderboard`.

## Lancer le projet

Depuis la racine `NuitInfo2026` :

```powershell
npm install
npm start
```

Puis ouvre `http://localhost:3000`. Les raccourcis sont aussi accessibles directement : `/lazergame/?mode=duo&launch=1` pour lancer le duo, `/lazergame/?mode=solo&launch=1` pour lancer le solo, `/lazergame/?mode=spectator&launch=1` pour observer, `/leaderboard` pour le classement et `/casino` pour S.L.O.T. L’observation en ligne utilise le WebSocket du serveur principal sur `/ws`.

`npm start` lancé depuis ce dossier délègue aussi au serveur de la racine. N’installe pas ce module comme serveur séparé.

## Contrôles

- `ZQSD` : se déplacer
- Souris / clic gauche ou `Espace` : viser et tirer
- `Maj` : dash
- `G` : guidage GPS
- `Tab` : classement et télémétrie

En duo local, le joueur 1 utilise `ZQSD` et `Espace`, le joueur 2 utilise les flèches et `Entrée`.

Les scores sont envoyés à `POST /api/leaderboard` et conservés dans `lazergame/data/leaderboard.json` (ou dans le chemin défini par `DATA_DIR`).
