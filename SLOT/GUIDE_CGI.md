# Guide de démonstration — défi CGI

## Où trouver S.L.O.T.

1. Ouvrir `index.html`, puis lancer ou reprendre le raid.
2. Ouvrir la carte CH2019 et rejoindre l’un des repères **O1 / O2**. Ils désignent deux oasis et leurs marchés.
3. Descendre de QrX16 avec **F**, approcher le marché, puis appuyer sur **E**.
4. Au marché, réparer la pompe (quête facultative) ou jouer à S.L.O.T. : choisir le risque, simuler, lire le protocole et le gain affiché, puis encaisser ou tenter **Quitte ou Double**.

Les mesures du module suivent la télémétrie du raid. Les gains sont appliqués à la batterie QrX16 et à la réserve d’eau; un Quitte ou Double perdu annule le protocole, retire 10% de batterie et 8% d’eau, et remet la série à zéro. Les jetons et les pourcentages sont des ressources fictives : aucune somme ni transaction réelle n’intervient. Le casino n’est accessible que dans les marchés des oasis, pas depuis la tablette.

Chaque oasis propose aussi une quête locale distincte : à O1, purger le sable, aligner la vanne et amorcer la pompe; à O2, rincer le préfiltre, remplacer la cartouche et sceller le réservoir. Chaque installation peut être réparée une fois : +20% d’eau et +40 points. L’état est conservé dans la sauvegarde du raid.

La station **S** est tenue par Sana, technicienne météo. Parle-lui à pied, puis suis sa procédure pour recalibrer la girouette : écouter, orienter, verrouiller. Elle remet une trousse médicale et 45 points. Les deux marchés ont aussi des habitantes nommées qui donnent des conseils et des indices.

Les repères **T1 / T2** sont des temples visibles sur la carte et dans le désert. Ils servent de points d’extension pour les épreuves laser prévues ensuite; ils ne contiennent pas encore de mini-jeu.

Le Quitte ou Double est volontairement très difficile : la chance dépend du score et des conditions, reste entre 3 et 12%, et baisse encore en ALL-IN ou sous forte chaleur. Le premier bouton affiche les probabilités, la mise et les conséquences; le second confirme le pari. Une victoire double les gains affichés. Un échec annule le protocole, retire 10% de batterie et 8% d’eau, conserve la mise déjà dépensée et remet la série à zéro.

## Mécanique casino et valeur d’usage

S.L.O.T. signifie **Simulateur Logistique d’Optimisation Tactique**. Les rouleaux représentent des protocoles réels du camp — solaire, économie d’énergie, hydratation, abri, radar et QrX16. HOLD permet de garder un symbole utile; PRUDENT limite la volatilité; ALL-IN engage aussi un jeton Eau pour un multiplicateur plus élevé. Quitte ou Double laisse le joueur décider s’il sécurise un protocole viable ou accepte une surcharge risquée.

La mécanique sert à apprendre à arbitrer entre énergie, hydratation, protection thermique et surveillance du périmètre à partir des capteurs réellement affichés dans CH2019. Une recharge solaire de trois jetons coûte 5% de batterie QrX16; les jetons et la série sont conservés dans le navigateur.

## Rôle de l’IA

L’IA fonctionne localement, sans API ni modèle distant configuré.

- Un score logistique transforme la combinaison et la télémétrie (température sol/air, hygrométrie, batterie, eau et serpent) en estimation de survie.
- Des valeurs de renforcement par symbole sont mises à jour après les protocoles appliqués ou refusés, sauvegardées dans `localStorage`, puis utilisées pour pondérer les tirages.
- Le Croupier adapte son conseil au style de risque observé, suggère un HOLD pertinent et peut signaler explicitement un bluff avec la cote estimée.
- Une analyse à voix haute et un affichage renforcé s’activent en mode fatigue; le son peut être coupé et les animations respectent la préférence de réduction des mouvements.

La température du sol fournie à S.L.O.T. est une estimation de simulation : elle dépasse l’air de 4 à 12 °C selon l’ensoleillement. Les autres valeurs proviennent directement de la partie.

## Références casino et bonus

- Jetons Énergie et Eau, séries, mise **ALL-IN**, rouleaux, symboles WILD, jackpot et multiplicateur.
- **Quitte ou Double** avec probabilité affichée et conséquences sur les réserves du raid.
- Mini-épreuve réflexe **STAR COMMAND**, liée au QG et récompensée par de la forme et des points.
- Easter egg **VEGAS NAMIB** : saisir `allin` quand le module est actif, ou cliquer cinq fois sur son titre.
- **404 · Mirage du Namib** : bouton de démonstration dans « Bonus CGI & IA », ou route `#404`.
- Sons de rouleaux et d’alertes, activables/désactivables dans le module.

## Lancer le projet

Le projet ne demande ni paquet npm ni serveur d’IA. Ouvrir `index.html` dans un navigateur ou servir le dossier comme site statique. Le module et ses styles sont chargés depuis `SLOT/slot-module.js` et `SLOT/slot-module.css`; ils font partie de la page principale.
