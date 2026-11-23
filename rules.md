# Règlement technique du jeu Ludo

**Version :** 1.0  
**Plateforme cible :** Mobile (Android / iOS)  
**Nombre de joueurs :** 2 à 4  
**Type de jeu :** Jeu de plateau multijoueur  
**Modes prévus :** Local, contre IA, multijoueur en ligne

---

# 1. Présentation du jeu

Le Ludo est un jeu de plateau stratégique dans lequel chaque joueur contrôle quatre pions de la même couleur.

L'objectif est d'être le premier joueur à déplacer ses quatre pions depuis leur base de départ jusqu'à la zone d'arrivée centrale.

Les déplacements sont déterminés par un dé classique à six faces.

## 1.1 Objectif

Chaque joueur doit :

1. Faire sortir ses quatre pions de sa base.
2. Parcourir le circuit principal.
3. Éviter les captures adverses.
4. Capturer les pions adverses lorsque cela est possible.
5. Atteindre son couloir d'arrivée.
6. Faire entrer ses quatre pions dans la zone centrale.

Le premier joueur ayant terminé avec ses quatre pions remporte la partie.

## 1.2 Caractéristiques

| Propriété | Valeur |
|---|---|
| Joueurs minimum | 2 |
| Joueurs maximum | 4 |
| Pions par joueur | 4 |
| Nombre maximum de pions | 16 |
| Nombre de dés | 1 |
| Faces du dé | 6 |
| Couleurs | Rouge, bleu, vert, jaune |
| Cases du parcours principal | 52 |
| Cases du couloir final | 5 par couleur |
| Dernière position | Centre du plateau |
| Sens de déplacement | Défini par le plateau |
| Condition de victoire | 4 pions arrivés |

---

# 2. Structure du plateau

Le plateau est constitué de quatre zones principales.

## 2.1 Bases de départ

Chaque joueur possède une base correspondant à sa couleur.

Chaque base contient quatre emplacements réservés aux pions.

Au début de la partie :

- Tous les pions sont dans leur base.
- Aucun pion ne peut avancer sans avoir été activé.
- Un pion doit obtenir une valeur autorisée pour sortir.

## 2.2 Parcours principal

Le parcours principal contient 52 cases.

Tous les joueurs utilisent ce même circuit.

Chaque couleur dispose d'une case de départ spécifique.

Les positions de départ sont espacées de 13 cases sur le parcours commun.

## 2.3 Cases protégées

Le plateau standard proposé possède huit cases protégées :

- Quatre cases de départ.
- Quatre cases supplémentaires marquées d'une étoile.

Les cases protégées empêchent la capture des pions.

Plusieurs pions de couleurs différentes peuvent occuper simultanément une case protégée.

## 2.4 Couloirs d'arrivée

Chaque couleur possède son propre couloir final.

Les couloirs sont privés :

- Rouge : accessible uniquement aux pions rouges.
- Bleu : accessible uniquement aux pions bleus.
- Vert : accessible uniquement aux pions verts.
- Jaune : accessible uniquement aux pions jaunes.

Les pions présents dans un couloir final ne peuvent pas être capturés.

## 2.5 Zone centrale

La zone centrale représente l'arrivée définitive.

Un pion arrivé au centre :

- Ne peut plus bouger.
- Ne peut plus être capturé.
- Ne peut plus revenir sur le plateau.
- Compte comme un pion terminé.

---

# 3. Initialisation de la partie

## Règle LUD-001 : Création de la partie

Une partie peut accueillir entre deux et quatre joueurs.

Chaque joueur reçoit :

- Une couleur unique.
- Quatre pions.
- Une base.
- Une case de départ.
- Un couloir d'arrivée.

## Règle LUD-002 : Position initiale

Tous les pions commencent dans leur base.

Aucun pion n'est actif au lancement de la partie.

## Règle LUD-003 : Détermination du premier joueur

Le premier joueur est choisi aléatoirement.

Une fois le premier joueur déterminé, les tours suivent un ordre fixe.

## Règle LUD-004 : Ordre des joueurs

Les joueurs jouent successivement.

À la fin du tour d'un joueur, le tour passe au joueur suivant encore actif.

Les joueurs ayant terminé leurs quatre pions sont ignorés dans la rotation.

---

# 4. Lancement du dé

## Règle LUD-005 : Valeurs possibles

Le dé possède six faces.

Résultats possibles :

`1, 2, 3, 4, 5, 6`

Chaque valeur doit avoir une probabilité théorique identique de `1/6`.

## Règle LUD-006 : Autorisation de lancer

Seul le joueur actif peut lancer le dé.

Le lancement est interdit :

- Pendant le tour d'un adversaire.
- Pendant une animation de déplacement.
- Lorsqu'un choix de pion est encore nécessaire.
- Lorsque la partie est terminée.

## Règle LUD-007 : Lancer unique

Chaque lancer produit une seule valeur.

Cette valeur doit être utilisée pour déplacer un seul pion ou faire sortir un pion de sa base.

Il est interdit de répartir la valeur du dé entre plusieurs pions.

---

# 5. Sortie des pions

## Règle LUD-008 : Condition de sortie

Dans le mode standard, un joueur doit obtenir un `6` pour faire sortir un pion de sa base.

## Règle LUD-009 : Position après sortie

Lorsqu'un pion sort :

1. Il quitte sa base.
2. Il est placé sur la case de départ de sa couleur.
3. Sa progression devient `0`.
4. La valeur `6` est consommée.

Le pion n'avance pas de six cases supplémentaires.

## Règle LUD-010 : Choix entre sortie et déplacement

Si un joueur obtient `6` et possède déjà des pions actifs, il peut :

- Sortir un nouveau pion.
- Déplacer un pion actif de six cases.

Le choix appartient au joueur.

## Règle LUD-011 : Plusieurs pions dans la base

Si plusieurs pions sont encore dans la base, le joueur peut choisir lequel faire sortir.

Tous les pions de la même couleur suivent les mêmes règles.

---

# 6. Déplacement des pions

## Règle LUD-012 : Déplacement normal

Un pion actif avance du nombre exact de cases indiqué par le dé.

Exemples :

- Dé = `1` : avancer d'une case.
- Dé = `3` : avancer de trois cases.
- Dé = `5` : avancer de cinq cases.

## Règle LUD-013 : Sens de déplacement

Tous les pions suivent le sens de circulation défini par le plateau.

Un pion ne peut jamais reculer volontairement.

## Règle LUD-014 : Déplacement indivisible

La valeur d'un lancer doit être utilisée entièrement sur un seul pion.

Exemple :

Un joueur obtient `5`.

Il ne peut pas déplacer un premier pion de trois cases et un deuxième pion de deux cases.

## Règle LUD-015 : Déplacement impossible

Un déplacement est impossible si :

- Le pion est encore dans sa base et la valeur ne permet pas de sortir.
- Le déplacement dépasse la position finale autorisée.
- Une barrière bloque le passage dans une variante où les barrières sont activées.
- Une autre règle configurée interdit le déplacement.

## Règle LUD-016 : Aucun déplacement possible

Si aucun pion ne peut effectuer de déplacement légal :

- Le lancer est perdu.
- Le joueur ne déplace aucun pion.
- Le moteur vérifie les éventuels bonus.
- Si aucun bonus n'existe, le tour passe au joueur suivant.

---

# 7. Règles du chiffre 6

## Règle LUD-017 : Lancer supplémentaire

Lorsqu'un joueur obtient `6`, il bénéficie d'un lancer supplémentaire.

Le bonus est accordé après la résolution du déplacement correspondant.

## Règle LUD-018 : Plusieurs 6 successifs

Un joueur peut obtenir plusieurs `6` consécutifs.

Chaque 6 peut être joué normalement lorsque la pénalité du troisième 6 est désactivée.

## Règle LUD-019 : Trois 6 consécutifs

La pénalité est désactivée par défaut et peut être activée avant le match. Si elle est activée et qu’un joueur obtient trois `6` consécutifs :

1. Le troisième lancer est annulé.
2. Aucun pion ne peut être déplacé avec ce troisième lancer.
3. Les déplacements des deux premiers lancers sont conservés.
4. Le tour du joueur se termine immédiatement.
5. Le tour passe au joueur suivant.

## Règle LUD-020 : Réinitialisation du compteur

Le compteur de `6` consécutifs est remis à zéro lorsqu'un joueur :

- Obtient une valeur différente de `6`.
- Termine son tour.
- Termine sa partie.

Un lancer bonus obtenu après une capture ne doit pas artificiellement augmenter ce compteur.

Seuls les résultats du dé égaux à `6` comptent.

---

# 8. Capture des pions

## Règle LUD-021 : Condition de capture

Un joueur capture un pion adverse lorsque son pion termine son déplacement exactement sur la case occupée par ce pion adverse.

La capture s'applique uniquement sur les cases ordinaires du parcours principal.

## Règle LUD-022 : Résolution de la capture

Lors d'une capture :

1. Le pion attaquant arrive sur la case.
2. Le pion adverse est retiré de cette case.
3. Le pion capturé retourne dans sa base.
4. Sa progression est réinitialisée.
5. Le joueur attaquant reçoit un lancer supplémentaire.

## Règle LUD-023 : Capture interdite

Une capture est impossible :

- Sur une case protégée.
- Dans un couloir d'arrivée.
- Dans la zone centrale.
- Sur une case traversée sans s'y arrêter.

## Règle LUD-024 : Retour à la base

Un pion capturé retrouve son état initial.

Il devra à nouveau obtenir un `6` pour sortir.

## Règle LUD-025 : Capture et bonus

Une capture accorde un seul lancer supplémentaire.

Si plusieurs conditions de bonus sont remplies au cours d'un même déplacement, elles ne doivent pas générer plusieurs lancers cumulés.

---

# 9. Cases protégées

## Règle LUD-026 : Protection contre la capture

Un pion situé sur une case protégée ne peut pas être capturé.

## Règle LUD-027 : Occupation multiple

Plusieurs pions peuvent partager une case protégée.

Les pions peuvent appartenir :

- Au même joueur.
- À des joueurs différents.

## Règle LUD-028 : Sortie sur une case occupée

Lorsqu'un joueur sort un pion sur sa case de départ déjà occupée, le pion est ajouté à cette case.

Aucune capture ne se produit.

## Règle LUD-029 : Traversée

Un pion peut traverser une case protégée occupée.

La présence d'autres pions ne bloque pas le passage dans le mode standard sans barrières.

---

# 10. Pions alliés et groupes

## Règle LUD-030 : Occupation commune

Plusieurs pions d'une même couleur peuvent occuper une même case.

## Règle LUD-031 : Déplacement individuel

Même lorsqu'ils partagent une case, les pions restent indépendants.

Un lancer ne peut déplacer qu'un seul pion.

## Règle LUD-032 : Groupes alliés

Dans la configuration standard proposée, un groupe de plusieurs pions alliés sur une case ordinaire est protégé contre une capture unique.

Cette protection ne crée pas une barrière.

Les autres pions peuvent traverser la case.

## Règle LUD-033 : Variante avec barrières

Lorsque le mode barrières est activé :

- Deux pions alliés sur la même case forment une barrière.
- Les adversaires ne peuvent pas traverser cette barrière.
- Les adversaires ne peuvent pas terminer leur déplacement sur cette barrière.
- Une barrière est dissoute lorsque ses pions ne sont plus au moins deux sur la case.

---

# 11. Couloir final

## Règle LUD-034 : Accès au couloir

Un pion peut accéder à son couloir final après avoir parcouru le circuit principal correspondant à sa couleur.

## Règle LUD-035 : Couloir privé

Chaque joueur utilise exclusivement le couloir de sa couleur.

## Règle LUD-036 : Protection du couloir

Les pions situés dans le couloir final ne peuvent pas être capturés.

## Règle LUD-037 : Déplacement dans le couloir

Les pions avancent normalement selon la valeur du dé.

Les déplacements restent soumis à la règle d'arrivée exacte.

---

# 12. Arrivée exacte

## Règle LUD-038 : Obligation d'obtenir la valeur exacte

Un pion doit obtenir exactement le nombre de cases nécessaires pour atteindre le centre.

Exemples :

| Cases restantes | Résultat du dé | Action |
|---|---|---|
| 1 | 1 | Arrivée validée |
| 1 | 4 | Déplacement interdit |
| 2 | 2 | Arrivée validée |
| 2 | 5 | Déplacement interdit |
| 4 | 4 | Arrivée validée |
| 4 | 6 | Déplacement interdit |

## Règle LUD-039 : Pion terminé

Lorsqu'un pion atteint le centre :

- Son état devient `FINISHED`.
- Il est retiré des pions déplaçables.
- Il est définitivement protégé.
- Il compte dans le nombre de pions terminés.

## Règle LUD-040 : Bonus d'arrivée

Dans la variante mobile proposée, terminer un pion accorde un lancer supplémentaire si le joueur n'a pas encore terminé ses quatre pions.

---

# 13. Conditions de victoire

## Règle LUD-041 : Victoire

Le premier joueur qui termine ses quatre pions est déclaré vainqueur.

## Règle LUD-042 : Fin immédiate

Dans le mode classique, la partie se termine dès qu'un joueur gagne.

## Règle LUD-043 : Classement complet

Dans le mode classement :

1. Le premier joueur ayant terminé obtient la première place.
2. Les autres joueurs continuent.
3. Le deuxième joueur ayant terminé obtient la deuxième place.
4. Le classement continue jusqu'à ce qu'il ne reste qu'un joueur.

## Règle LUD-044 : Exclusion des tours

Un joueur ayant terminé tous ses pions ne participe plus aux tours suivants.

---

# 14. Gestion du tour

## Règle LUD-045 : Début du tour

Au début du tour :

1. Le joueur devient actif.
2. Le moteur autorise le lancer du dé.
3. Le compteur de `6` consécutifs est initialisé si le joueur commence un nouveau tour.

## Règle LUD-046 : Analyse des déplacements

Après chaque lancer, le moteur doit calculer tous les déplacements légaux.

## Règle LUD-047 : Sélection du pion

Si plusieurs déplacements sont possibles, le joueur doit choisir le pion à déplacer.

Si un seul déplacement est possible, l'application peut le sélectionner automatiquement.

## Règle LUD-048 : Exécution

Après sélection :

1. Le moteur valide le déplacement.
2. La position du pion est mise à jour.
3. Les collisions sont analysées.
4. Les captures sont résolues.
5. L'arrivée éventuelle est vérifiée.
6. Les bonus sont calculés.
7. Le moteur détermine la suite du tour.

## Règle LUD-049 : Passage au joueur suivant

Le tour passe au joueur suivant lorsqu'aucun lancer supplémentaire n'est disponible.

## Règle LUD-050 : Priorité de fin de partie

La victoire doit être vérifiée immédiatement après un déplacement.

Si le joueur a terminé ses quatre pions, la partie se termine avant toute attribution de lancer supplémentaire.

---

# 15. Cas particuliers

| ID | Situation | Comportement |
|---|---|---|
| EDGE-001 | Tous les pions sont dans la base, dé différent de 6 | Aucun mouvement |
| EDGE-002 | Tous les pions sont dans la base, dé = 6 | Sortie autorisée |
| EDGE-003 | Plusieurs pions peuvent sortir | Choix du joueur |
| EDGE-004 | Plusieurs pions peuvent avancer | Choix du joueur |
| EDGE-005 | Aucun déplacement légal | Lancer perdu |
| EDGE-006 | Un pion dépasse l'arrivée | Déplacement interdit |
| EDGE-007 | Un pion arrive sur une case protégée occupée | Cohabitation |
| EDGE-008 | Un pion arrive sur un adversaire non protégé | Capture |
| EDGE-009 | Un pion traverse un adversaire | Pas de capture |
| EDGE-010 | Un pion capture un adversaire | Retour à la base |
| EDGE-011 | Un joueur obtient 6 | Lancer supplémentaire |
| EDGE-012 | Un joueur obtient trois 6 consécutifs | Troisième 6 annulé si la pénalité est activée |
| EDGE-013 | Un joueur termine un pion | Pion verrouillé |
| EDGE-014 | Un joueur termine ses quatre pions | Victoire |
| EDGE-015 | Un joueur abandonne | Application des règles d'abandon |
| EDGE-016 | Un joueur se déconnecte | Gestion de la reconnexion |
| EDGE-017 | Animation interrompue | Restaurer un état logique cohérent |
| EDGE-018 | Action effectuée hors tour | Action rejetée |
| EDGE-019 | Double clic sur un pion | Un seul déplacement |
| EDGE-020 | Double lancement du dé | Un seul résultat validé |

---

# 16. Machine à états du jeu

Le moteur doit gérer les états suivants :

| État | Description |
|---|---|
| `WAITING` | Partie en attente |
| `INITIALIZING` | Initialisation des joueurs |
| `ROLL_DICE` | Attente du lancer |
| `SELECT_PAWN` | Attente du choix du pion |
| `MOVING` | Déplacement en cours |
| `RESOLVE_MOVE` | Vérification des captures et arrivées |
| `RESOLVE_TURN` | Vérification des bonus |
| `NEXT_PLAYER` | Passage au joueur suivant |
| `PAUSED` | Partie suspendue |
| `GAME_OVER` | Partie terminée |

## 16.1 Cycle principal

```text
WAITING
   |
   v
INITIALIZING
   |
   v
ROLL_DICE
   |
   v
Calcul des déplacements légaux
   |
   +-- Aucun déplacement possible
   |      |
   |      v
   |   RESOLVE_TURN
   |
   v
SELECT_PAWN
   |
   v
MOVING
   |
   v
RESOLVE_MOVE
   |
   +-- Capture éventuelle
   |
   +-- Arrivée éventuelle
   |
   v
Vérification de victoire
   |
   +-- Victoire --> GAME_OVER
   |
   v
RESOLVE_TURN
   |
   +-- Bonus --> ROLL_DICE
   |
   v
NEXT_PLAYER
   |
   v
ROLL_DICE
```

---

# 17. Modèle de données

## 17.1 Structure d'un pion

```json
{
  "id": "red_1",
  "playerId": "player_1",
  "color": "RED",
  "state": "BASE",
  "progress": -1
}
```

### États possibles

```text
BASE
TRACK
HOME_PATH
FINISHED
```

### Progression recommandée

| Progression | Signification |
|---|---|
| -1 | Dans la base |
| 0 à 50 | Parcours principal |
| 51 à 55 | Couloir final |
| 56 | Arrivée centrale |

Pour chaque pion, la progression est relative à sa propre couleur.

## 17.2 Calcul de la position

Pour les cases du parcours commun :

```text
boardPosition = (startOffset + progress) % 52
```

Les offsets des différentes couleurs sont espacés de 13 cases.

Exemple :

```json
{
  "RED": 0,
  "GREEN": 13,
  "YELLOW": 26,
  "BLUE": 39
}
```

Ces offsets doivent être adaptés à l'orientation graphique du plateau.

## 17.3 Structure d'un joueur

```json
{
  "id": "player_1",
  "name": "Player 1",
  "color": "RED",
  "isAI": false,
  "hasFinished": false,
  "finishedPawns": 0,
  "pawns": [
    "red_1",
    "red_2",
    "red_3",
    "red_4"
  ]
}
```

## 17.4 Structure d'une partie

```json
{
  "gameId": "game_001",
  "status": "ROLL_DICE",
  "currentPlayerIndex": 0,
  "diceValue": null,
  "consecutiveSixes": 0,
  "players": [],
  "winnerId": null,
  "turnNumber": 1
}
```

## 17.5 Configuration des règles

```json
{
  "maxPlayers": 4,
  "pawnsPerPlayer": 4,
  "diceFaces": 6,
  "requiredRollToExit": [6],
  "extraRollOnSix": true,
  "thirdSixPenaltyEnabled": false,
  "maxConsecutiveSixes": 3,
  "thirdSixPenalty": "CANCEL_THIRD",
  "captureEnabled": true,
  "extraRollOnCapture": true,
  "extraRollOnFinish": true,
  "safeSquaresEnabled": true,
  "blockadesEnabled": false,
  "exactFinishRequired": true,
  "fullRankingEnabled": false,
  "turnTimeoutSeconds": 30
}
```

---

# 18. Fonctions principales du moteur

Le moteur de jeu doit exposer les fonctions suivantes.

## Gestion de partie

```text
createGame()
startGame()
pauseGame()
resumeGame()
endGame()
resetGame()
```

## Gestion des joueurs

```text
addPlayer()
removePlayer()
getCurrentPlayer()
getNextPlayer()
```

## Gestion du dé

```text
rollDice()
validateDiceRoll()
resetDice()
```

## Gestion des pions

```text
getMovablePawns()
canExitBase()
canMovePawn()
movePawn()
returnPawnToBase()
finishPawn()
```

## Gestion des règles

```text
isSafeSquare()
canCapture()
resolveCapture()
isBlockade()
canPassBlockade()
canEnterHomePath()
canFinishPawn()
```

## Gestion des tours

```text
startTurn()
resolveTurn()
grantExtraRoll()
endTurn()
```

## Conditions de victoire

```text
checkPlayerVictory()
checkGameOver()
getRanking()
```

Toutes les fonctions qui modifient l'état doivent être contrôlées par le moteur de jeu.

L'interface graphique ne doit pas modifier directement les positions des pions.

---

# 19. Modes de jeu

## 19.1 Multijoueur local

Caractéristiques :

- 2 à 4 joueurs.
- Un seul appareil.
- Tours successifs.
- Aucune connexion Internet nécessaire.
- Sauvegarde locale possible.

## 19.2 Joueur contre IA

Caractéristiques :

- Un joueur humain.
- Un à trois adversaires IA.
- Plusieurs niveaux de difficulté.

### IA facile

- Choisit aléatoirement parmi les déplacements légaux.

### IA normale

Priorités possibles :

1. Capturer un adversaire.
2. Faire sortir un nouveau pion.
3. Rejoindre une case protégée.
4. Approcher de l'arrivée.

### IA difficile

Évalue les risques et opportunités :

- Risque de capture au prochain tour.
- Possibilités de capture.
- Distance restante jusqu'à l'arrivée.
- Sécurité des cases.
- Nombre de pions déjà terminés.
- Position des adversaires.

L'IA ne doit jamais connaître les futurs résultats du dé.

## 19.3 Multijoueur en ligne

Fonctionnalités :

- Création de salons.
- Codes d'invitation.
- Parties privées.
- Matchmaking public.
- Reconnexion.
- Gestion des abandons.
- Synchronisation de l'état.
- Validation serveur des actions.

### Sécurité

Pour empêcher la triche :

- Les dés sont générés côté serveur.
- Le serveur valide les mouvements.
- Le serveur conserve l'état officiel.
- Les clients envoient uniquement des intentions d'action.
- Les clients ne peuvent pas modifier eux-mêmes les résultats.

---

# 20. Gestion des interruptions

## Règle LUD-051 : Fermeture de l'application

Dans une partie locale, l'état de la partie peut être sauvegardé automatiquement.

Au redémarrage, le joueur peut reprendre sa partie.

## Règle LUD-052 : Déconnexion réseau

En mode multijoueur en ligne :

1. Le serveur détecte la déconnexion.
2. Le joueur dispose d'un délai de reconnexion.
3. L'état de la partie reste conservé.
4. Le joueur peut récupérer son tour si les règles de temps le permettent.

## Règle LUD-053 : Abandon

Un joueur peut abandonner volontairement.

En mode victoire simple, il perd la partie.

En mode classement, il est placé selon les règles de classement des abandons.

## Règle LUD-054 : Expiration du temps

Si le temps du joueur expire :

- Si un seul déplacement est légal, il peut être exécuté automatiquement.
- Sinon, le moteur peut sélectionner un déplacement légal ou faire perdre le lancer, selon la configuration.
- Si aucun déplacement n'est possible, le moteur résout directement le tour.

Le moteur doit utiliser une politique déterministe et identique pour tous les joueurs.

---

# 21. Animations et interface

## 21.1 Animation du dé

Le lancement du dé doit comporter :

1. Une animation de rotation.
2. L'affichage du résultat.
3. La mise en évidence des pions déplaçables.

L'animation ne doit pas déterminer la valeur du dé.

La valeur doit être générée préalablement par le moteur ou reçue du serveur.

## 21.2 Animation des pions

Un pion doit avancer visuellement case par case.

Sa position logique ne doit pas dépendre de la durée de l'animation.

## 21.3 Sélection des pions

Après un lancer :

- Les pions légaux sont mis en évidence.
- Les pions non déplaçables ne sont pas sélectionnables.
- Le joueur peut appuyer sur un pion autorisé.
- Le moteur valide l'action avant l'animation.

## 21.4 Gestion des interactions

Pendant une animation :

- Désactiver le lancement du dé.
- Empêcher les doubles déplacements.
- Empêcher les actions hors tour.
- Conserver un état de jeu cohérent.

---

# 22. Tests obligatoires

## Tests des dés

- Vérifier que les résultats sont compris entre 1 et 6.
- Vérifier que les 6 donnent un lancer supplémentaire.
- Vérifier que le troisième 6 est jouable par défaut et annulé lorsque la pénalité est activée.
- Vérifier la réinitialisation du compteur.

## Tests des déplacements

- Sortie d'un pion avec 6.
- Refus de sortie avec une autre valeur.
- Déplacement normal.
- Refus de déplacement au-delà de l'arrivée.
- Détection de tous les pions déplaçables.
- Refus des actions hors tour.

## Tests des captures

- Capture sur case ordinaire.
- Aucune capture sur case protégée.
- Retour d'un pion capturé dans sa base.
- Bonus après capture.
- Absence de capture lors d'une simple traversée.

## Tests d'arrivée

- Entrée dans le couloir final.
- Refus d'accès au couloir adverse.
- Arrivée avec valeur exacte.
- Refus d'un lancer supérieur à la distance restante.
- Verrouillage d'un pion terminé.
- Victoire après le quatrième pion.

## Tests de synchronisation

- Déconnexion d'un joueur.
- Reconnexion.
- Double action envoyée au serveur.
- Action illégale envoyée par un client.
- Synchronisation après interruption d'animation.
- Reprise d'une partie sauvegardée.

---

# 23. Règles de développement

Le moteur de jeu doit respecter les principes suivants :

1. Les règles doivent être indépendantes de l'interface graphique.
2. Les déplacements doivent être déterministes à partir de l'état et du dé.
3. Toute action doit être validée avant exécution.
4. Chaque pion doit posséder un identifiant unique.
5. Chaque joueur doit posséder une couleur unique.
6. Le moteur doit empêcher les actions simultanées non autorisées.
7. Les règles configurables doivent être centralisées.
8. Le système doit pouvoir sauvegarder et restaurer une partie.
9. Le moteur doit être testable sans interface graphique.
10. Le même moteur de règles doit pouvoir être utilisé en mode local, contre IA et en ligne.

---

# 24. Configuration recommandée pour la première version

Pour une première version mobile, utiliser :

| Fonctionnalité | Configuration |
|---|---|
| Joueurs | 2 à 4 |
| Pions par joueur | 4 |
| Sortie | 6 obligatoire |
| Bonus sur 6 | Activé |
| Trois 6 consécutifs | Troisième annulé si la pénalité est activée |
| Capture | Activée |
| Bonus sur capture | Activé |
| Cases protégées | Activées |
| Barrières | Désactivées |
| Arrivée exacte | Obligatoire |
| Bonus d'arrivée | Activé |
| Victoire | Premier à terminer 4 pions |
| Sauvegarde locale | Activée |
| Minuteur | Optionnel |

Cette configuration constitue le règlement de référence de l'application. Elle n'est pas présentée comme l'unique variante officielle du Ludo.

**Important :** toute fonctionnalité supplémentaire doit préserver la cohérence du moteur de jeu et ne jamais permettre une action contraire aux règles configurées.

---

# 25. Critères d'acceptation

Le jeu est considéré comme fonctionnel lorsque :

- Une partie peut être créée avec 2 à 4 joueurs.
- Chaque joueur commence avec 4 pions dans sa base.
- Les dés produisent uniquement des valeurs de 1 à 6.
- Un 6 permet de sortir un pion.
- Les déplacements respectent la progression autorisée.
- Les captures fonctionnent correctement.
- Les cases protégées empêchent les captures.
- Les lancers supplémentaires sont appliqués correctement.
- Les trois 6 consécutifs sont gérés.
- Les pions accèdent correctement à leur couloir final.
- L'arrivée nécessite un résultat exact.
- Le premier joueur terminant ses 4 pions gagne.
- Les actions illégales sont rejetées.
- La partie ne peut pas rester bloquée à cause d'un état incohérent.
- Les règles du jeu sont appliquées de manière identique à tous les joueurs.

**Fin du règlement technique — Ludo v1.0**