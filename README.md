# Ludo Royal & Prison

Créez une partie sur un appareil, contre l’ordinateur ou sur le réseau local (LAN).

## Variantes

- [Ludo standard](rules.md) — les départs et les étoiles sont protégés. Un pion capturé retourne à sa base.
- [Ludo africain](rules-ci.md) — deux pions alliés forment une barrière. Aucun départ ni aucune étoile ne protège des captures. Un pion capturé est emprisonné et peut retourner à sa base sur un 6.
- **Ludo personnalisé** — choisissez les règles à la création de la partie. En LAN, l’hôte transmet les règles de la partie à tous les joueurs.

## Règles personnalisables

- Sortie de la base sur un 6 ou sur n’importe quel lancer.
- Cases protégées et barrières, activables indépendamment.
- Captures désactivées, retour à la base ou prison. La libération de prison demande un 6, quel que soit le réglage de sortie de la base.
- Relance après un 6, une capture ou l’arrivée d’un pion. Chaque relance peut être activée séparément. Plusieurs relances déclenchées par le même coup donnent un seul lancer supplémentaire.
- Annulation du troisième 6 consécutif.
- Arrivée sur un lancer exact ou arrivée autorisée avec un lancer supérieur.
- Victoire au premier joueur qui termine ou classement complet. Chronomètre par tour de 15, 30 ou 45 secondes, ou désactivé.

## Développement

- `npm test` lance les tests du moteur et du protocole LAN.
- `npm run typecheck` vérifie les types TypeScript.
- `npm run build:apk` génère l’APK Android dans `dist/ludo-mobile-local.apk`.
