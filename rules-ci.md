# Règlement technique — Ludo personnalisé

**Version :** 1.0  
**Base :** Ludo classique à un dé  
**Joueurs :** 2 à 4  
**Pions :** 4 par joueur  
**Plateforme cible :** application mobile (local, IA et multijoueur en ligne)

> **Statut du règlement :** variante personnalisée. Les conventions ci-dessous précisent les cas non définis explicitement afin que les règles puissent être implémentées sans ambiguïté.

## 1. Objectif

Le premier joueur à amener **ses quatre pions au centre** remporte la partie. **Aucune capture n'est nécessaire pour gagner.** Un pion emprisonné doit être libéré puis terminer son parcours pour compter dans la victoire.

## 2. Plateau et matériel

- Chaque joueur possède une couleur, une base de quatre pions et un couloir final privé.
- Le parcours principal comporte **52 cases** ; les départs des quatre couleurs sont espacés de 13 cases.
- Chaque couleur possède un couloir final de **cinq cases**, puis une case d'arrivée centrale.
- Le jeu utilise **un dé à six faces**.
- **Aucune case du parcours principal n'est protégée**, y compris les cases de départ et les anciennes cases étoilées.
- Chaque camp possède une **zone de prison**, distincte de sa base, pour accueillir les pions adverses capturés.
- Les couloirs finaux et le centre ne sont pas des cases capturables : chaque couloir est réservé à sa couleur et un pion terminé ne joue plus.

## 3. Préparation et ordre des tours

1. Chaque joueur place ses quatre pions dans sa base.
2. Le premier joueur est choisi aléatoirement.
3. Les tours suivent un ordre fixe, puis reviennent au premier joueur.
4. Seul le joueur actif peut lancer le dé ou déplacer ses pions.
5. Un joueur qui a terminé ses quatre pions quitte la rotation des tours si le mode classement complet est activé ; en mode victoire simple, la partie se termine immédiatement.

## 4. Sortir un pion de sa base

**R-01 — Sortie sur un 6.** Un pion en base ne peut entrer sur le parcours que lorsqu'un joueur obtient **6**. Cette action consomme entièrement le lancer : le pion est posé sur la case de départ de sa couleur avec une progression de `0`, sans avancer de six cases supplémentaires.

**R-02 — Choix sur un 6.** Si plusieurs actions sont légales, le joueur choisit **une seule** des actions suivantes :

- sortir un pion de sa propre base ;
- libérer un de ses pions emprisonnés ;
- faire avancer un pion déjà actif de six cases.

**R-03 — Case de départ vulnérable.** Une sortie peut capturer un **pion adverse isolé** présent sur la case de départ. Une sortie est interdite si cette case contient une **barrière adverse** (voir section 7). Les pions alliés déjà présents sur cette case peuvent être rejoints.

## 5. Déplacements

**R-04 — Valeur exacte du lancer.** Pour déplacer un pion actif, on le fait avancer exactement du nombre de cases indiqué par le dé. On ne peut ni reculer, ni partager la valeur d'un dé entre plusieurs pions.

**R-05 — Parcours.** Le pion suit son parcours de couleur sur le circuit principal, puis entre uniquement dans son propre couloir final après avoir effectué le tour requis.

**R-06 — Traversée.** Un pion peut passer au-dessus d'un pion isolé et au-dessus de pions alliés, mais **ne peut jamais traverser une barrière adverse**.

**R-07 — Déplacement impossible.** Un déplacement est illégal s'il dépasse l'arrivée exacte, franchit une barrière adverse ou aboutit sur une barrière adverse. Si aucun coup n'est légal, le lancer est perdu, sous réserve d'un éventuel bonus de relance lié au 6.

## 6. Captures et emprisonnement

**R-08 — Capture.** Lorsqu'un pion termine son mouvement sur une case du parcours principal occupée par **exactement un pion adverse**, celui-ci est capturé. Le simple passage au-dessus d'un pion ne suffit pas.

**R-09 — Prison.** Le pion capturé :

1. quitte immédiatement sa case ;
2. passe à l'état `PRISONER` ;
3. est placé dans la **prison du camp du joueur qui l'a capturé** ;
4. reste la propriété de son joueur d'origine ;
5. ne peut plus être déplacé tant qu'il n'est pas libéré.

Le pion capturé **ne retourne donc pas dans sa propre base**.

**R-10 — Plusieurs prisonniers.** Une prison peut contenir plusieurs pions de couleurs et propriétaires différents, sans limite de capacité. Un joueur peut avoir plusieurs de ses pions capturés dans différentes prisons adverses.

**R-11 — Capture automatique, mais non obligatoire pour gagner.** Si un coup choisi se termine sur un pion adverse isolé, la capture se produit automatiquement. Le joueur **n'a aucune obligation de rechercher une capture**, ni d'avoir capturé un adversaire avant de gagner.

**R-12 — Bonus de capture.** Une capture donne **un lancer supplémentaire**, selon cette configuration de base. Ce bonus n'ajoute pas plusieurs relances si l'action avait également été effectuée avec un 6.

## 7. Barrières

**R-13 — Formation.** **Deux pions ou plus appartenant au même joueur et occupant la même case du parcours principal forment une barrière.** Les pions restent indépendants : ils ne se déplacent pas comme un groupe.

**R-14 — Blocage.** Un pion adverse :

- ne peut pas s'arrêter sur une barrière ;
- ne peut pas la traverser, même si son lancer lui permettrait d'aller au-delà ;
- ne peut pas capturer les pions qui la composent tant qu'elle existe.

**R-15 — Pions alliés.** Un pion du même joueur peut traverser ou rejoindre sa propre barrière. Une barrière est dissoute dès qu'il reste moins de deux pions alliés sur cette case.

**R-16 — Aucune case protégée.** La résistance d'une barrière n'est **pas** une protection de case : une fois la barrière dissoute, le pion isolé restant est capturable sur n'importe quelle case du circuit.

**R-17 — Sortie de base bloquée.** Si une barrière adverse occupe la case de départ d'une couleur, aucun pion de cette couleur ne peut sortir de sa base tant que la barrière subsiste. Un 6 peut servir à libérer un prisonnier ou à jouer un autre coup légal.

> **Convention explicite :** les barrières sont activées **uniquement sur le parcours principal**. Le couloir final appartient à un seul joueur et n'utilise pas la mécanique de blocage.

## 8. Libération des prisonniers

**R-18 — Dé nécessaire.** Le propriétaire d'un pion emprisonné doit obtenir un **6** pour pouvoir le libérer. Seul le propriétaire peut déclencher cette action, même si le pion se trouve dans le camp d'un adversaire.

**R-19 — Un pion par 6.** Chaque 6 utilisé pour une libération permet de récupérer **un seul pion**. Si plusieurs pions lui appartiennent en prison, le joueur choisit lequel libérer, quelle que soit la prison où il se trouve.

**R-20 — Destination.** Un pion libéré retourne dans la base de son propriétaire avec une progression de `-1`. La libération consomme le 6. Il faut un autre 6 pour faire sortir le pion de sa base.

**R-21 — Occupation de la case de départ.** Le pion retourne dans sa base quelle que soit l'occupation de la case de départ. Les règles de capture et de barrière s'appliquent lorsque le pion sort de sa base.

**R-22 — Relance.** Le 6 utilisé pour une libération donne un **lancer supplémentaire**, comme tout 6 valide.

**R-23 — Absence de 6.** Un joueur dont tous les pions sont en base et/ou en prison ne peut rien faire avec un lancer différent de 6 ; il passe son tour, sauf bonus déjà dû selon les règles de tour.

## 9. Règles du 6 et tours supplémentaires

**R-24 — Relance après 6.** Un résultat égal à 6 donne un lancer supplémentaire, y compris lorsque ce 6 est utilisé pour sortir ou libérer un pion. La relance est accordée même lorsqu'aucune action n'est possible avec le 6, sauf pénalité du troisième 6.

**R-25 — Trois 6 consécutifs.** La pénalité est désactivée par défaut. Si elle est activée avant le match et que le joueur obtient **trois 6 consécutifs**, le **troisième 6 est annulé**, aucune action n'est jouée avec ce lancer et le tour passe au joueur suivant. Les actions des deux premiers 6 sont conservées.

**R-26 — Compteur.** Le compteur des 6 consécutifs augmente seulement quand le résultat du dé est 6. Un autre résultat le remet à zéro ; il est aussi remis à zéro à la fin du tour. Une relance gagnée par capture ne vaut pas un 6 en elle-même.

**R-27 — Bonus d'arrivée.** Terminer un pion accorde un lancer supplémentaire tant que le joueur n'a pas déjà gagné. Les bonus de capture, d'arrivée et de 6 ne se cumulent **jamais en plusieurs relances pour une seule action**.

## 10. Couloir final et arrivée exacte

**R-28 — Couloir privé.** Après avoir achevé le circuit principal, un pion pénètre dans le couloir final de sa couleur. Aucune capture n'est possible dans ce couloir.

**R-29 — Arrivée exacte obligatoire.** Pour atteindre la case centrale, le joueur doit obtenir **exactement** le nombre de pas restants. Un résultat supérieur ne permet pas de bouger ce pion, et les pas excédentaires ne sont pas reportés sur un autre pion.

**Exemples :**

| Distance restante | Dé | Résultat |
|---|---:|---|
| 3 | 3 | Pion terminé |
| 3 | 5 | Ce pion ne bouge pas |
| 1 | 1 | Pion terminé |
| 1 | 6 | Ce pion ne bouge pas |

**R-30 — Pion terminé.** Un pion arrivé au centre passe à l'état `FINISHED`. Il ne peut plus être déplacé, emprisonné ou capturé.

## 11. Fin de partie

**R-31 — Victoire.** Le premier joueur dont les quatre pions sont `FINISHED` gagne immédiatement, **même s'il n'a effectué aucune capture**.

**R-32 — Prisonniers.** Un pion détenu ne compte pas comme terminé. Son propriétaire doit d'abord obtenir un 6 pour le libérer, puis le conduire à l'arrivée.

**R-33 — Classement facultatif.** En mode « classement complet », les joueurs restants peuvent continuer pour établir les places suivantes ; les joueurs déjà terminés ne jouent plus.

## 12. Cas particuliers à tester

| Cas | Résolution |
|---|---|
| Sortie sur une case contenant un pion adverse isolé | Le pion adverse est emprisonné dans le camp du joueur qui sort |
| Sortie sur une case contenant une barrière adverse | Sortie interdite |
| Libération avec une case de départ occupée | Retour à la base autorisé |
| Deux pions alliés sur la même case | Barrière formée |
| Un pion quitte une barrière de deux pions | Barrière dissoute ; pion restant capturable |
| Un déplacement traverse une barrière adverse | Déplacement interdit |
| Un déplacement traverse un pion adverse isolé | Autorisé ; aucune capture |
| Un joueur n'a plus de pion actif, mais possède des prisonniers | Il tente d'obtenir 6 pour libérer un pion |
| Un joueur possède des prisonniers dans plusieurs camps | Un 6 permet d'en choisir un dans n'importe quel camp |
| Un 6 provoque une capture lors d'une sortie | Une seule relance au total |
| Trois 6 consécutifs | Si la pénalité est activée, troisième annulé et tour terminé |
| Dé supérieur à la distance d'arrivée d'un pion | Ce pion ne peut pas jouer ce dé |
| Quatrième pion atteint le centre | Victoire immédiate, pas de relance |

## 13. Modèle de données recommandé

### États d'un pion

- `BASE` : pion non encore sorti ;
- `TRACK` : pion sur le parcours principal ;
- `PRISONER` : pion détenu dans le camp d'un adversaire ;
- `HOME_PATH` : pion dans son propre couloir final ;
- `FINISHED` : pion au centre.

### Progression relative

- `-1` : pion en base ou prisonnier (distingués par `state`) ;
- `0` à `50` : circuit principal ;
- `51` à `55` : couloir final ;
- `56` : arrivée centrale.

Sur le circuit principal uniquement :

```text
boardIndex = (startOffset[color] + progress) % 52
```

Les offsets de départ des couleurs sont espacés de 13 cases. Les cases de couloir et la case centrale sont représentées séparément.

### Exemple d'un pion emprisonné

```json
{
  "id": "red_2",
  "ownerId": "player_red",
  "color": "RED",
  "state": "PRISONER",
  "progress": -1,
  "capturedByPlayerId": "player_blue",
  "prisonCampId": "player_blue"
}
```

Lors de la libération, les champs de captivité sont remis à `null`, `state` devient `BASE` et `progress` devient `-1`.

### Configuration des règles

```json
{
  "mode": "CUSTOM_PRISON_LUDO",
  "playersMin": 2,
  "playersMax": 4,
  "pawnsPerPlayer": 4,
  "diceCount": 1,
  "diceFaces": 6,
  "exitRoll": 6,
  "safeSquaresEnabled": false,
  "startSquaresProtected": false,
  "blockadesEnabled": true,
  "blockadeMinimumAlliedPawns": 2,
  "blockadesBlockEnemyPassage": true,
  "captureEnabled": true,
  "captureRequiredToWin": false,
  "captureAction": "IMPRISON_IN_CAPTOR_CAMP",
  "releaseRoll": 6,
  "releaseAction": "RETURN_TO_OWN_START",
  "releaseConsumesRoll": true,
  "releaseBlockedByEnemyBlockade": true,
  "extraRollOnSix": true,
  "extraRollOnCapture": true,
  "extraRollOnFinish": true,
  "thirdSixPenaltyEnabled": false,
  "maxConsecutiveSixes": 3,
  "thirdSixPenalty": "CANCEL_THIRD_ONLY",
  "exactFinishRequired": true,
  "pawnsRequiredToWin": 4
}
```

## 14. Règles techniques pour l'application mobile

1. Le **moteur de règles** détermine les actions légales ; l'interface n'altère jamais directement les positions ni les prisons.
2. À chaque lancer, le moteur calcule les mouvements possibles, les sorties et les libérations possibles.
3. Une libération est proposée visuellement lorsque le joueur obtient 6 et possède un prisonnier libérable.
4. Les prisons affichent clairement la **couleur du propriétaire** de chaque pion et le camp qui le détient.
5. Toute capture met à jour de manière atomique la position du pion attaquant, l'état du prisonnier et le contenu de la prison.
6. La validation des barrières se fait **avant** d'exécuter un déplacement sur le parcours ou une sortie de base.
7. Les animations n'influencent pas les décisions du moteur : elles affichent seulement des actions déjà validées.
8. En ligne, les dés, les coups, les captures et les libérations sont **validés côté serveur**.
9. La sauvegarde doit inclure le tour, le compteur des 6, les positions, les prisons et les états des pions.
10. Le moteur doit vérifier la victoire immédiatement après chaque arrivée au centre.

## 15. Résumé de la variante

| Règle | Valeur |
|---|---|
| Nombre de dés | 1 |
| Sortie de base | 6 obligatoire |
| Cases protégées | **Aucune** |
| Capture | **Emprisonnement dans le camp du joueur attaquant** |
| Libération | **6 obligatoire**, un prisonnier par 6 |
| Position après libération | Base du propriétaire |
| Capture obligatoire pour gagner | **Non** |
| Barrières | **Oui, dès 2 pions alliés sur une case** |
| Traversée des barrières adverses | **Interdite** |
| Arrivée exacte | **Obligatoire** |
| Victoire | 4 pions au centre |

---

**Fin du règlement — Ludo personnalisé, version 1.0.**
