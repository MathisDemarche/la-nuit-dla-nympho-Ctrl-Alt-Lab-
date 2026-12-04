# Plan de travail — Vigie du camp

Ce document sert à répartir le travail en parallèle. Le brief et les exigences du défi restent dans [`readme.md`](readme.md). Le site doit rester **une seule page**, intégrée au site de l’équipe, avec une direction artistique désertique, très graphique, semi-cartoon et inspirée d’un cockpit de jeu.

## État actuel

Au chargement, l’accueil illustré permet de lancer ou reprendre le raid et de simuler un dépassement; le jeu reste intégré à cette même page. Le raid en vue de dessus alterne marche et conduite de QrX16 et propose douze étapes réparties en deux chapitres. Après les six protocoles du premier raid, un SOS oublié par CH2019 lance le sauvetage d’Amara : décodage du signal, archive du Temple des Éclats, triangulation, calcul d’une fenêtre météo avec Sana, rétablissement du relais et extraction au Temple du Vent. Chaque étape a son mini-jeu; la progression est sauvegardée et la réussite affiche un récapitulatif avant de poursuivre.

La tablette CH2019 apparaît sous forme compacte en bas à droite avec mini-carte GPS, tracé, capteurs, journal, inventaire et prochain repère. O1/O2 conduisent à deux oasis avec marchés, habitantes nommées et quêtes distinctes; la cache 4 propose un tri de balise. Sana tient une quête facultative de calibration et donne une trousse médicale; elle intervient aussi dans l’arc principal du chapitre II. T1/T2 accueillent les énigmes principales de l’histoire complète. S.L.O.T. reste uniquement aux marchés; la chance réduite à 3–12%, la mise et les pertes sont affichées avant confirmation. Les objets du sac restaurent les jauges, les récompenses ajoutent des objets et la sauvegarde conserve leur état. La carte et la boucle de jeu sont isolées pour que leur erreur de rendu ne bloque pas les déplacements.

## Organisation du code

- `index.html` reste le point d’entrée unique du site.
- `assets/css/` contient les styles découpés par écran et composant, dont `transitions.css` pour les animations d’entrée/sortie.
- `assets/js/app.js` est le point d’initialisation; la logique est répartie par responsabilité :
  - `core/` : état, audio et sauvegarde;
  - `telemetry/` : modèle des capteurs et affichage;
  - `missions/` : progression, quêtes, protocoles et inventaire;
  - `player/` : déplacements et commandes;
  - `world/` : éléments du décor, rendu, carte et boucle de jeu;
  - `ui/` : tablette, commandes de mission et transitions partagées (avec respect de `prefers-reduced-motion`).
- `SLOT/` regroupe le module S.L.O.T. et sa documentation.

Les scripts principaux sont chargés dans l’ordre dans `index.html`; ils partagent leur état de page, et `app.js` est le dernier pour démarrer la mission après le chargement des fonctionnalités.

```text
assets/
├── css/
│   ├── base.css
│   ├── game.css
│   ├── tablet.css
│   ├── responsive.css
│   ├── market.css
│   ├── launch.css
│   ├── tablet-enhancements.css
│   ├── assistant.css
│   ├── protocols.css
│   ├── responsive-overrides.css
│   ├── side-quests.css
│   └── transitions.css
└── js/
    ├── app.js
    ├── core/ (state, feedback, persistence)
    ├── telemetry/ (model, display)
    ├── missions/ (progress, side-quests, protocols, inventory)
    ├── player/ (movement, controls)
    ├── world/ (landmarks, renderer, map, game-loop)
    └── ui/ (tablet, mission-controls, transitions)
```

## Tâches à répartir

| Lot | Responsable conseillé | Travail | Livrable / critère de fin | Avancement |
|---|---|---|---|---|
| **1. Direction artistique** | Design / illustration | Affiner l’ambiance Namib : dunes, lumière ocre et ambre, roches, camp, détails de télémétrie. Garder un rendu graphique et légèrement cartoon, sans réduire la lisibilité des chiffres et alertes. | Proposition visuelle appliquée ou liste de retouches concrètes pour l’illustration et la palette. | Étendu : accueil illustré, rover et explorateur, hélisurface, boulders et arbustes morts, trame déterministe |
| **2. Interface et ergonomie** | UI / intégration | Relire la hiérarchie visuelle du cockpit. Vérifier que l’état de mission, les mesures et la consigne d’alerte sont repérables immédiatement, surtout sur téléphone. | Une page responsive avec libellés, unités, seuils et bouton facilement repérables. | Accueil avec lancement du raid; tablette terrain renforcée et ouverte sur la carte; aide radio de Nia; fenêtres de protocole et de réussite; commandes tactiles |
| **3. Simulation des capteurs** | JavaScript / IoT | Examiner les cycles jour/nuit, les variations progressives et la cohérence entre température, humidité et vent. Régler les seuils et rendre les événements simulés compréhensibles. Ne pas utiliser de `Math.random()` brut. | Mesures qui évoluent en continu de façon crédible; seuils affichés cohérents avec les réactions. | Terminé : cycle accéléré de 15 min, signaux corrélés, ressources du raid et facteurs de risque |
| **4. Alertes et interaction** | JavaScript / UX | Vérifier le bouton obligatoire, l’alerte visuelle, la consigne et le retour à l’état normal. Définir les réactions distinctes pour chaleur, sécheresse, vent fort et détection périphérique si elles sont conservées. | Un dépassement manuel déclenche immédiatement une alerte claire et une action conseillée; l’état revient ensuite à la normale. | Bouton de simulation à l’accueil et dans la tablette; douze protocoles jouables, rapport final, hélisurface conditionnée par les seuils et sons désactivables |
| **5. Courbe et télémétrie** | Visualisation de données | Vérifier l’échelle et le seuil tracé, la mise à jour en direct, les unités et la lisibilité de l’historique. | Courbe compréhensible sans bibliothèque externe obligatoire et cohérente avec les valeurs affichées. | Aperçu vivant sur l’accueil, prévision à +15 minutes, courbe de température, carte GPS et journal des douze protocoles |
| **6. Intégration au site d’équipe** | Intégration / coordination | Relier la page au menu ou à la page d’accueil du site existant. Si le site est hébergé dans un autre dossier ou dépôt, porter le cockpit dans son arborescence sans créer une page isolée. | Lien direct vers la page depuis le site d’équipe et chemin de restitution prêt. | Terminé pour le site disponible : `index.html` est sa racine et le lien direct |
| **7. Vérification finale et restitution** | Coordination / relecture | Vérifier les exigences du défi, les textes français, l’affichage mobile et les scénarios d’alerte. Préparer les phrases finales de présentation. | Checklist validée, lien direct et résumé de 2 à 3 phrases : objet, mesures, seuil et réaction. | Relecture statique : accueil/lancement, tablette, commandes, sauvegardes, douze protocoles et branchement CGI revus; rendu navigateur à valider |
| **8. Défi CGI — expérience casino utile** | Jeu / UX / IA locale | Relier une mécanique de jetons et de prise de risque aux décisions de survie, à la télémétrie et aux réserves. Documenter l’IA et les bonus pour le jury. | Fonctionnalité intégrée, aucun argent réel, IA utile et guide de démonstration. | S.L.O.T. dans les marchés des oasis; ressources connectées, profil IA local, easter eggs et [`SLOT/GUIDE_CGI.md`](SLOT/GUIDE_CGI.md) |

## Ordre conseillé

1. Poser l’identité visuelle et le parcours d’accueil/raid dans la page unique (**lots 1 et 2**).
2. Relier les protocoles jouables et S.L.O.T. au jumeau numérique, aux seuils et à la télé-assistance (**lots 3, 4, 5 et 8**).
3. Rendre `index.html` accessible à la racine du site disponible (**lot 6**).
4. Vérifier le rendu navigateur à la prochaine occasion, puis préparer la restitution (**lot 7**).

## Règles de coordination

- Garder le cockpit sur **une seule page** et accessible depuis le site de l’équipe.
- Ne pas modifier le brief d’origine dans `readme.md`; consigner l’avancement ici.
- Garder la structure de page dans `index.html`, les styles dans le fichier CSS du domaine concerné et la logique dans le module JavaScript correspondant. Conserver l’ordre de chargement des scripts et laisser `assets/js/app.js` comme point d’initialisation.
- Conserver les unités physiques, les seuils visibles et une consigne compréhensible pour chaque alerte.
- Aucune mesure ne doit sembler figée ou sauter sans cause; les capteurs restent déterministes et n’emploient pas `Math.random()`. L’aléatoire reste réservé aux mécaniques casino.

## Résumé de restitution à compléter

> CH2019 est une balise de camp simulée qui suit en direct la température, l’hygrométrie, les rafales et le périmètre, avec une prévision à quinze minutes et un bouton de dépassement immédiat. Elle guide deux chapitres et douze étapes sur la tablette GPS, et déclenche une consigne de mise en sécurité au-dessus de 46 °C, sous 12 % d’humidité ou au-delà de 55 km/h; Nia suit le bilan vital et recommande QrX16 ou l’hélisurface.

