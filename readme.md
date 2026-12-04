v# CONTEXTE PROJET — NUIT DE L'INFO & DÉFI CTRL+ALT+LAB (MYDIL LILLE)

## Lancer le projet

Le site et le Dédale du Namib utilisent maintenant un serveur Node.js unifié à la racine du dépôt. Prérequis : Node.js 20 ou plus.

```powershell
npm install
npm start
```

Ouvre ensuite `http://localhost:3000`.

- Jeu principal : `/`
- Épreuve laser des temples (solo) : `/lazergame/`
- Dédale direct en duo local : `/lazergame/?mode=duo&launch=1`
- Dédale direct en solo : `/lazergame/?mode=solo&launch=1`
- Dédale en spectateur : `/lazergame/?mode=spectator&launch=1`
- Classement partagé : `/leaderboard`
- S.L.O.T. : `/casino`
- Santé du serveur : `/health`

Le serveur compresse les réponses, met les fichiers statiques en cache avec revalidation et conserve les vidéos consultables par plages. Le leaderboard est stocké dans `lazergame/data/leaderboard.json`; `DATA_DIR` permet de choisir un stockage persistant. La progression du raid principal reste enregistrée dans le navigateur.

Variables utiles : `PORT` (3000 par défaut), `HOST` (0.0.0.0 par défaut), `DATA_DIR` et `TRUST_PROXY=1` si le serveur est derrière un reverse proxy de confiance.

## 1. Cadre & Objectif
Nous sommes en pleine Nuit de l'Info et nous développons l'application web de notre équipe, incluant un objet connecté imaginaire sous forme de **jumeau numérique interactif** pour le défi **Ctrl+Alt+Lab** (apporté par le hub **myDiL — Laboratoire Innovation Digitale d'EPSI Lille**, fablab spécialisé impression 3D, découpe laser, électronique, IoT).
- **Sujet national de référence** : *"L'assistance numérique d'un explorateur en conditions extrêmes"* (mission *Seul dans le Namib* avec Stéphane Lévin, 121 jours en solitaire dans le désert du Namib pendant l'été austral : chaleur extrême, très faible hygrométrie, gestion de l'eau/énergie/santé/habitat/sécurité, raids à pied ou avec la mule robotisée **QrX16**, surveillance/alertes périmétriques type **CH2019**, sorties extravéhiculaires, vérification du paquetage et télé-assistance vie).
- **Principe** : prototype d'objet connecté simulé en temps réel (jumeau numérique), **aucun matériel physique requis**, intégré directement au site de l'équipe.

## 2. Exigences obligatoires du défi Ctrl+Alt+Lab (à toujours respecter)
1. **Identité claire** : nom de l'objet, ce qu'il mesure, où il est installé, et pourquoi il est utile au regard du sujet national.
2. **Simulation réaliste (ZÉRO `Math.random()` brut)** : données qui évoluent dans le temps avec cycles (ex. cycle jour/nuit), variations progressives, bruit corrélé/filtré réaliste et événements physiques crédibles (pas de nombres qui sautent aléatoirement n'importe comment).
3. **Affichage en direct** : mise à jour automatique et continue (jauges, courbes, schémas/tableaux de bord).
4. **Réaction au dépassement de seuil** : alerte visuelle claire, changement d'état de l'interface, message/consigne automatique et/ou action simulée.
5. **Bouton obligatoire « Simuler un dépassement »** : bouton bien visible sur la page qui déclenche immédiatement le dépassement de seuil et la réaction associée.
- **Restitution** : page intégrée au site de l'équipe (lien direct, jamais isolée) + résumé clair de 2 à 3 phrases (objet, mesures, seuil -> réaction).

## 3. Direction Artistique & Ambiance ("Game + IoT technique, semi-cartoon détaillé")
Je veux un rendu **ultra graphique, visuel et immersif**, avec :
- **Vibe** : rover d'exploration, dunes & roches du désert du Namib, brume côtière, soleil écrasant / crépuscule ocre & ambre, cockpit de télémétrie et balises terrain.
- **Style visuel** : **un peu cartoon mais très détaillé** — des contours nets, une mise en scène expressive et lisible façon jeu vidéo / interface de mission tactique, **sans tomber dans le cartoon enfantin ou simpliste**. L'intégration IoT doit rester **crédible, précise et technique** (unités physiques, capteurs, seuils, horodatage, états système, jumeau numérique réactif, courbes de télémétrie).
- **Lisibilité & ergonomie** : même en condition de "fatigue de Nuit de l'Info", les informations critiques, les états de seuil et les contrôles doivent être immédiats.

## 4. Règles de travail avec toi (Copilote)
- Garde cette identité, ce lore (Namib / QrX16 / CH2019 / assistance explorateur) et cette direction artistique (semi-cartoon détaillé + IoT sérieux) dans tes propositions UI, SVG/Canvas, textes et fonctionnalités.
- Propose du code **propre, modulaire, prêt à être intégré** dans notre site d'équipe, en privilégiant la fluidité, l'impact visuel et la fiabilité de la simulation.
- Quand tu proposes des évolutions, explique brièvement comment elles re  nforcent les critères de notation (pertinence sujet national, crédibilité simulation, affichage en direct/lisibilité, réaction au seuil, originalité/finition).

# myDiL Lille
Le myDiL (Laboratoire Innovation Digitale) de l'EPSI Lille est le fablab de l'école : impression 3D, découpe laser, électronique, objets connectés. Nos étudiants y prototypent des projets IoT tout au long de l'année.

## Le défi: Ctrl+Alt+Lab : donnez vie à un objet connecté imaginaire

### Theme:
IoT, jumeau numérique, visualisation de données en temps réel

### Lot:
*Défi réservé aux équipes des sites situés en France (lots utilisables uniquement en France).*

Les trois équipes du podium reçoivent des cartes cadeaux Illicado (valables dans plus de 200 enseignes), à raison d'une e-carte par membre inscrit sur la plateforme :

- 1re place : 25 € par membre
- 2e place : 20 € par membre
- 3e place : 15 € par membre
Chaque équipe du podium reçoit aussi un trophée imprimé en 3D au myDiL (nom de l'équipe et place), et chacun de ses membres une médaille en bois gravée à son prénom.

Les e-cartes sont envoyées par mail, à l'adresse d'inscription, au plus tard deux semaines après la publication des résultats. Les trophées et médailles sont envoyés par courrier : nous contacterons chaque équipe par mail pour obtenir une adresse de livraison unique.

Contact : Julien COMBLEZ, Coach myDiL, EPSI Lille – [julien.comblez@competences-developpement.fr](mailto:julien.comblez@competences-developpement.fr)

**Apporté par le hub :** [EPSI LILLE](https://www.nuitdelinfo.com/hubs/01a1ba7e-4ea8-73dd-b9f6-14a42f1f0722)

Imaginez l'objet connecté qui manque au sujet de la nuit, et faites-le vivre dans votre site comme s'il envoyait de vraies mesures.

Le myDiL (Laboratoire Innovation Digitale) de l'EPSI Lille est le fablab de l'école : impression 3D, découpe laser, électronique, objets connectés. Nos étudiants y prototypent des projets IoT tout au long de l'année.

Dans un vrai projet d'objet connecté, on prototype souvent l'interface avant d'avoir le matériel, en simulant les données : c'est le principe du jumeau numérique.

Votre mission : imaginer l'objet connecté qui serait vraiment utile dans le contexte du sujet national (un capteur, une balise, un boîtier...), puis l'intégrer à votre site sous forme de jumeau numérique.

Le défi est ouvert à tous les niveaux : une version simple se fait en une heure, les équipes expérimentées peuvent aller beaucoup plus loin. Aucun matériel n'est nécessaire.

## Elements attendus
Votre objet doit :

1. Avoir une identité : un nom, ce qu'il mesure, où il serait installé, et pourquoi il est utile au regard du sujet national.
2. Produire des données simulées crédibles, qui évoluent dans le temps (variation progressive, bruit, pics, cycles...). Des nombres tirés au hasard qui sautent dans tous les sens ne suffisent pas.
3. Afficher ses données en direct : la page se met à jour toute seule (jauge, courbe, tableau de bord...).
4. Réagir quand un seuil est dépassé : alerte, changement visuel, message, action automatique...
5. Proposer sur sa page un bouton « Simuler un dépassement » qui déclenche immédiatement la réaction au seuil.
Critères d'évaluation (sur 20) :

- Pertinence de l'objet par rapport au sujet national : 5 points
- Crédibilité de la simulation des données : 4 points
- Affichage en direct, lisibilité : 4 points
- Réaction au dépassement de seuil : 4 points
- Originalité, interaction, finition : 3 points

## Mode de restitution
À rendre :

- Le lien direct vers la page de votre objet connecté, intégrée au site de votre équipe.
- 2 à 3 phrases : ce qu'est votre objet, ce qu'il mesure, quel seuil déclenche quelle réaction.
Ne seront pas évalués : un objet sans lien avec le sujet national, des données figées qui ne bougent pas, une page isolée sans lien avec le site de l'équipe, un rendu sans bouton « Simuler un dépassement ».

"C:\Users\mathi\Downloads\LaNuitDeLInfo2026-Sujet-2-Explorateur-2018.pdf"
myDiL Lille
Le myDiL (Laboratoire Innovation Digitale) de l'EPSI Lille est le fablab de l'école : impression 3D, découpe laser, électronique, objets connectés. Nos étudiants y prototypent des projets IoT tout au long de l'année.

Le défi: Ctrl+Alt+Lab : donnez vie à un objet connecté imaginaire
Theme:
IoT, jumeau numérique, visualisation de données en temps réel

Lot:
Défi réservé aux équipes des sites situés en France (lots utilisables uniquement en France).

Les trois équipes du podium reçoivent des cartes cadeaux Illicado (valables dans plus de 200 enseignes), à raison d'une e-carte par membre inscrit sur la plateforme :

1re place : 25 € par membre
2e place : 20 € par membre
3e place : 15 € par membre
Chaque équipe du podium reçoit aussi un trophée imprimé en 3D au myDiL (nom de l'équipe et place), et chacun de ses membres une médaille en bois gravée à son prénom.

Les e-cartes sont envoyées par mail, à l'adresse d'inscription, au plus tard deux semaines après la publication des résultats. Les trophées et médailles sont envoyés par courrier : nous contacterons chaque équipe par mail pour obtenir une adresse de livraison unique.

Contact : Julien COMBLEZ, Coach myDiL, EPSI Lille – julien.comblez@competences-developpement.fr

Apporté par le hub : EPSI LILLE

Imaginez l'objet connecté qui manque au sujet de la nuit, et faites-le vivre dans votre site comme s'il envoyait de vraies mesures.

Le myDiL (Laboratoire Innovation Digitale) de l'EPSI Lille est le fablab de l'école : impression 3D, découpe laser, électronique, objets connectés. Nos étudiants y prototypent des projets IoT tout au long de l'année.

Dans un vrai projet d'objet connecté, on prototype souvent l'interface avant d'avoir le matériel, en simulant les données : c'est le principe du jumeau numérique.

Votre mission : imaginer l'objet connecté qui serait vraiment utile dans le contexte du sujet national (un capteur, une balise, un boîtier...), puis l'intégrer à votre site sous forme de jumeau numérique.

Le défi est ouvert à tous les niveaux : une version simple se fait en une heure, les équipes expérimentées peuvent aller beaucoup plus loin. Aucun matériel n'est nécessaire.

Elements attendus
Votre objet doit :

Avoir une identité : un nom, ce qu'il mesure, où il serait installé, et pourquoi il est utile au regard du sujet national.
Produire des données simulées crédibles, qui évoluent dans le temps (variation progressive, bruit, pics, cycles...). Des nombres tirés au hasard qui sautent dans tous les sens ne suffisent pas.
Afficher ses données en direct : la page se met à jour toute seule (jauge, courbe, tableau de bord...).
Réagir quand un seuil est dépassé : alerte, changement visuel, message, action automatique...
Proposer sur sa page un bouton « Simuler un dépassement » qui déclenche immédiatement la réaction au seuil.
Critères d'évaluation (sur 20) :

Pertinence de l'objet par rapport au sujet national : 5 points
Crédibilité de la simulation des données : 4 points
Affichage en direct, lisibilité : 4 points
Réaction au dépassement de seuil : 4 points
Originalité, interaction, finition : 3 points
Mode de restitution
À rendre :

Le lien direct vers la page de votre objet connecté, intégrée au site de votre équipe.
2 à 3 phrases : ce qu'est votre objet, ce qu'il mesure, quel seuil déclenche quelle réaction.
Ne seront pas évalués : un objet sans lien avec le sujet national, des données figées qui ne bougent pas, une page isolée sans lien avec le site de l'équipe, un rendu sans bouton « Simuler un dépassement ».
