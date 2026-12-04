# Guide jury — Making-of Mission Namib

## Où trouver le making-of

Le suivi apparaît sur l’écran d’accueil, sous l’illustration du désert. Le bouton **Journal de nuit · en direct** y mène sans lancer la partie. La carte isométrique propose six repères interactifs : sélectionnez-les à la souris ou au clavier pour parcourir les récits et les photos. Le fil chronologique complet reste replié dessous. **Ouvrir la capsule 3D** ouvre l’archive immersive avec les cinq photos et les deux vidéos.

## Ce que le jury peut voir

- Une chronologie fondée sur les heures des commits Git et les noms horodatés des photos.
- Le départ presque vide, les traces de la nuit, les retours joueurs et les corrections apportées.
- Une scène isométrique originale à explorer : QG, table de travail, rover, oasis marchande et temple sont représentés en petites scènes illustrées.
- Des photos et des récits reliés aux repères, avec navigation au clavier et adaptation aux écrans mobiles.
- Un suivi vivant des étapes du raid, des contrats des oasis et des balises jouées dans le navigateur.
- Un fil local qui ajoute automatiquement les départs, contrats, succès et transmissions importantes.
- Un bouton de partage natif (ou copie du texte) et un export du journal en Markdown.

## Automatisation et IA

Le suivi s’appuie sur les événements réels du jeu et la sauvegarde locale `namib-raid-save-v2`. Le navigateur conserve les événements sur cet appareil dans `localStorage`; il n’y a ni serveur de collecte, ni publication automatique. Les erreurs JavaScript non interceptées peuvent également être ajoutées localement au journal.

Le récapitulatif est assemblé automatiquement à partir de ces données par des règles JavaScript. **Il n’appelle pas de modèle IA ni d’API distante** : nous ne présentons donc pas ce générateur déterministe comme une IA générative. La voix du jeu utilise la synthèse française disponible dans le navigateur, avec les noms du rover et de la liaison prononcés en toutes lettres et des pauses entre les phrases.

## Itérations montrées

1. **Point de départ — 03 décembre, 19:45** : le premier commit ne contenait qu’un fichier de test vide.
2. **Premier monde jouable — 04 décembre, 03:36** : terrain en vue de dessus, personnage, QrX16 et protocoles.
3. **Quêtes et personnages — 04 décembre, 04:40** : missions plus lisibles, voix, PNJ et journal.
4. **Retours joueurs** : rendu du jeu absent, plantage de la carte, objectifs confus et S.L.O.T. trop rentable. Le journal les expose comme des problèmes signalés puis repris, sans leur inventer une heure.

Les heures historiques proviennent de `git log --date=iso` et des horodatages embarqués dans les noms des photos. Les photos et vidéos elles-mêmes sont dans ce dossier.

## Lancer la démo

Ouvrir `../index.html` dans un navigateur moderne, puis choisir **Entrer dans l’expédition**. Le jeu et le journal utilisent des fichiers statiques. La voix de Nia dépend de la synthèse vocale disponible dans le navigateur.

## Partage et réseaux sociaux

**Partager le récit** ouvre le menu de partage du système si le navigateur le permet; sinon, le texte est copié pour être collé sur le réseau choisi par l’équipe. Aucun compte social ni lien d’équipe n’était présent dans les fichiers fournis, donc aucun profil n’est inventé.

