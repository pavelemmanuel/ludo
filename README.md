# Ludo Royal & Prison

Créez une partie sur un appareil, contre l’ordinateur ou sur le réseau local (LAN).

Si le dé ne laisse qu’un seul coup légal, le jeu le joue automatiquement après l’animation du lancer. Quand plusieurs coups sont possibles, le joueur choisit son pion.

Si aucun coup n’est possible, le tour passe au joueur suivant, même sur un 6.

Le **Duel à deux couleurs** est disponible en partie locale, contre l’ordinateur et en LAN, avec les trois variantes de règles. Un joueur contrôle le rouge et le jaune, l’autre le vert et le bleu. Chaque lancer sert à un seul pion de l’une des deux couleurs du joueur. Les deux couleurs d’un même joueur ne se capturent pas. Une barrière se forme avec des pions de la même couleur. Le premier à amener ses huit pions au centre gagne.

## Variantes

- [Ludo standard](rules.md) — les départs et les étoiles sont protégés. Un pion capturé retourne à sa base.
- [Ludo africain](rules-ci.md) — deux pions alliés forment une barrière. Aucun départ ni aucune étoile ne protège des captures. Les captures envoient les pions en prison. Un 6 permet de libérer un prisonnier. Dans le couloir final, le pion attend le lancer exact pour atteindre le centre en un coup. Les captures et les arrivées au centre ne donnent pas de relance.
- **Ludo personnalisé** — choisissez les règles à la création de la partie. En LAN, l’hôte transmet les règles de la partie à tous les joueurs.

## Règles personnalisables

- Sortie de la base sur un 6 ou sur n’importe quel lancer.
- Cases protégées et barrières, activables indépendamment. Lorsque les barrières sont activées, une option permet aussi de bloquer le passage à travers ses propres barrières.
- Dans tout mode avec barrières, un pion seul peut occuper la case de sortie d’un adversaire encore en jeu. Un deuxième pion de sa couleur ne peut pas l’y rejoindre pour former une barrière.
- Captures désactivées, retour à la base ou prison. La libération de prison demande un 6, quel que soit le réglage de sortie de la base.
- Relance après un 6, une capture ou l’arrivée d’un pion. Chaque relance peut être activée séparément. Plusieurs relances déclenchées par le même coup donnent un seul lancer supplémentaire.
- Annulation du troisième 6 consécutif.
- Arrivée sur un lancer exact ou arrivée autorisée avec un lancer supérieur.
- Arrivée au centre en un seul coup depuis le couloir. Cette option est désactivée par défaut. Lorsqu’elle est activée, un pion déjà dans le couloir attend le lancer exact pour atteindre le centre.
- Victoire au premier joueur qui termine ou classement complet. Chronomètre par tour de 15, 30 ou 45 secondes, ou désactivé.

## Développement

- `npm test` lance les tests du moteur et du protocole LAN.
- `npm run typecheck` vérifie les types TypeScript.
- `npm run build:apk` génère l’APK Android dans `dist/ludo-mobile-local.apk`.
