import { normalizeRulesetId } from '../engine/rulesets';
import type { RulesetId } from '../engine/types';

export type Language = 'fr' | 'en';

export function getRulesetLabel(t: Translations, id: RulesetId | 'CUSTOM_PRISON'): string {
  return { STANDARD: t.standardRuleset, AFRICAN: t.africanRuleset, CUSTOM: t.customRuleset }[normalizeRulesetId(id)];
}

export interface Translations {
  appTitle: string;
  appSubtitle: string;
  resumeSavedMatch: string;
  singleDeviceMode: string;
  computerMode: string;
  lanMode: string;
  lanModeDesc: string;
  rulesGuide: string;
  languageLabel: string;
  rulesetLabel: string;
  standardRuleset: string;
  standardRulesetDesc: string;
  africanRuleset: string;
  africanRulesetDesc: string;
  africanAlliedBlockadeRule: string;
  blockadeStartSquareRule: string;
  africanFinishBonusRule: string;
  directFinishFromLaneDescription: string;
  customRuleset: string;
  customRulesetDesc: string;
  customRuleLabels: {
    exitOnSix: string;
    safeSquares: string;
    blockades: string;
    blockadesBlockAlliedPassage: string;
    captures: string;
    prisons: string;
    extraRollOnSix: string;
    extraRollOnCapture: string;
    extraRollOnFinish: string;
    exactFinish: string;
    directFinishFromLane: string;
  };
  winModeLabel: string;
  classicWin: string;
  fullRankingWin: string;
  turnTimerLabel: string;
  timerOff: string;
  playersTitle: string;
  diagonalPairsLabel: string;
  diagonalPairsDescription: string;
  addPlayer: string;
  removePlayer: string;
  humanSeat: string;
  aiEasy: string;
  aiNormal: string;
  aiHard: string;
  startMatch: string;
  back: string;
  lanHostTab: string;
  lanJoinTab: string;
  createLobby: string;
  roomCodeLabel: string;
  hostIpLabel: string;
  discoveredLobbies: string;
  noLobbiesFound: string;
  joinByIpOrCode: string;
  connectBtn: string;
  waitingForPlayers: string;
  connectedPlayers: string;
  rollDice: string;
  rolling: string;
  settingsLabel: string;
  boardStyleLabel: string;
  boardStyleClassic: string;
  boardStyleCoast: string;
  boardStyleCourt: string;
  boardStyleArcade: string;
  boardStyleGarden: string;
  boardStyleCandy: string;
  boardDefaultsHint: string;
  restoreBoardDefaults: string;
  controlStyleLabel: string;
  controlStyleClassic: string;
  controlStyleHarbor: string;
  controlStyleCrest: string;
  controlStyleConsole: string;
  controlStyleMeadow: string;
  controlStyleSugar: string;
  pawnStyleLabel: string;
  pawnStyleSailor: string;
  pawnStyleRoyal: string;
  pawnStylePin: string;
  pawnStyleSprout: string;
  pawnStyleJelly: string;
  pawnStyleSculpted: string;
  pawnStyleOriginal: string;
  pawnSpeedLabel: string;
  pawnSpeedSlow: string;
  pawnSpeedNormal: string;
  pawnSpeedFast: string;
  selectPawnPrompt: string;
  thirdSixPenaltyLabel: string;
  thirdSixPenaltyDescription: string;
  thirdSixCancelled: string;
  africanThirdSixCancelled: string;
  turnCancelled: string;
  passTurn: string;
  pendingDice: string;
  africanTurnRule: string;
  extraRollSix: string;
  extraRollCapture: string;
  extraRollFinish: string;
  prisonCampLabel: string;
  prisonEmpty: string;
  releasePrisonerPrompt: string;
  blockadeBadge: string;
  safeSquareBadge: string;
  turnLabel: string;
  forfeitedLabel: string;
  forfeitBtn: string;
  victoryTitle: string;
  winnerAnnouncement: string;
  playAgain: string;
  returnHome: string;
  choosePawnModalTitle: string;
  actionExitBase: string;
  actionReleasePrisoner: string;
  actionMovePawn: string;
  colorNames: {
    RED: string;
    GREEN: string;
    YELLOW: string;
    BLUE: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  fr: {
    appTitle: 'LUDO ROYAL & PRISON',
    appSubtitle: 'Plateau Tactique • 1 Appareil & Multijoueur LAN',
    resumeSavedMatch: 'Reprendre la partie sauvegardée',
    singleDeviceMode: 'Sur un appareil',
    computerMode: 'Contre l’IA',
    lanMode: 'Multijoueur LAN',
    lanModeDesc: 'Même Wi-Fi ou point d’accès',
    rulesGuide: 'Règles du jeu',
    languageLabel: 'Langue',
    rulesetLabel: 'Version des Règles',
    standardRuleset: 'Ludo Standard (Classique)',
    standardRulesetDesc: '8 cases protégées (étoiles/départs), capture → retour base, sans barrières.',
    africanRuleset: 'Ludo africain',
    africanRulesetDesc: 'Aucune case protégée, captures sans relance, prisons et barrières (2+ pions alliés). Libération sur un 6.',
    africanAlliedBlockadeRule: 'Un pion peut rejoindre une barrière alliée en s’arrêtant sur sa case. Il peut en repartir sur un lancer ultérieur, mais il ne peut pas la franchir.',
    blockadeStartSquareRule: 'Impossible de former une barrière sur la case de sortie d’un adversaire encore en jeu. Un pion seul peut l’occuper.',
    africanFinishBonusRule: 'L’arrivée au centre ne donne pas de relance.',
    directFinishFromLaneDescription: 'Une fois dans son couloir, le pion reste sur la case où il a atterri jusqu’à obtenir le résultat exact pour atteindre le centre.',
    customRuleset: 'Ludo personnalisé',
    customRulesetDesc: 'Choisissez les règles de votre partie, les relances, la condition de victoire et le chronomètre.',
    customRuleLabels: {
      exitOnSix: 'Sortie de la base sur un 6 uniquement',
      safeSquares: 'Cases protégées (départs et étoiles)',
      blockades: 'Barrières (2 pions alliés ou plus)',
      blockadesBlockAlliedPassage: 'Bloquer le passage à travers ses propres barrières',
      captures: 'Captures',
      prisons: 'Prisons (libération sur un 6)',
      extraRollOnSix: 'Relance après un 6',
      extraRollOnCapture: 'Relance après une capture',
      extraRollOnFinish: 'Relance après l’arrivée d’un pion au centre',
      exactFinish: 'Lancer exact pour atteindre le centre',
      directFinishFromLane: 'Aller au centre en un seul coup depuis le couloir',
    },
    winModeLabel: 'Condition de Fin',
    classicWin: 'Victoire Immédiate (1er à 4 pions)',
    fullRankingWin: 'Classement Complet (1er, 2e, 3e)',
    turnTimerLabel: 'Minuteur par Tour',
    timerOff: 'Désactivé',
    playersTitle: 'Joueurs',
    diagonalPairsLabel: 'Duel à deux couleurs',
    diagonalPairsDescription: 'Deux joueurs, huit pions chacun. L’un joue rouge et jaune, l’autre vert et bleu. Un lancer peut servir à l’une ou l’autre de ses couleurs.',
    addPlayer: '+ Ajouter un joueur',
    removePlayer: 'Retirer',
    humanSeat: 'Humain',
    aiEasy: 'IA Facile',
    aiNormal: 'IA Normale',
    aiHard: 'IA Difficile',
    startMatch: 'Lancer la Partie',
    back: 'Retour',
    lanHostTab: 'Héberger un Salon',
    lanJoinTab: 'Rejoindre un Salon',
    createLobby: 'Ouvrir le Salon LAN',
    roomCodeLabel: 'Code Salon',
    hostIpLabel: 'Adresse Hôte LAN',
    discoveredLobbies: 'Salons détectés sur le réseau local',
    noLobbiesFound: 'Recherche de salons sur le Wi-Fi local...',
    joinByIpOrCode: 'Adresse IP de l’hôte (ex: 192.168.1.42:4568 ou 127.0.0.1:4568)',
    connectBtn: 'Rejoindre le Salon',
    waitingForPlayers: 'En attente des joueurs (min. 2)...',
    connectedPlayers: 'Joueurs dans le salon',
    rollDice: 'LANCER LE DÉ',
    rolling: 'Lancer...',
    settingsLabel: 'Paramètres',
    boardStyleLabel: 'Plateau',
    boardStyleClassic: 'Classique',
    boardStyleCoast: 'Côte des marées',
    boardStyleCourt: 'Cour royale',
    boardStyleArcade: 'Arcade rétro',
    boardStyleGarden: 'Jardin flottant',
    boardStyleCandy: 'Atelier des bonbons',
    boardDefaultsHint: 'Chaque plateau a ses propres commandes et pions. Vous pouvez les personnaliser ci-dessous.',
    restoreBoardDefaults: 'Rétablir les styles du plateau',
    controlStyleLabel: 'Commandes des joueurs',
    controlStyleClassic: 'Classiques',
    controlStyleHarbor: 'Marines',
    controlStyleCrest: 'Armoiries',
    controlStyleConsole: 'Console',
    controlStyleMeadow: 'Prairie',
    controlStyleSugar: 'Confiserie',
    pawnStyleLabel: 'Style des pions',
    pawnStyleSailor: 'Marins',
    pawnStyleRoyal: 'Royaux',
    pawnStylePin: 'Repères',
    pawnStyleSprout: 'Pousses',
    pawnStyleJelly: 'Gelées',
    pawnStyleSculpted: 'Sculpté 3D',
    pawnStyleOriginal: 'Original',
    pawnSpeedLabel: 'Vitesse des pions',
    pawnSpeedSlow: 'Lente',
    pawnSpeedNormal: 'Normale',
    pawnSpeedFast: 'Rapide',
    selectPawnPrompt: 'Touchez un pion illuminé (ou un prisonnier) à jouer',
    thirdSixPenaltyLabel: 'Pénalité au troisième 6',
    thirdSixPenaltyDescription: 'Désactivée par défaut. Si elle est activée, le troisième 6 consécutif annule le lancer et met fin au tour.',
    thirdSixCancelled: 'Trois 6 consécutifs ! Lancer annulé, fin du tour.',
    africanThirdSixCancelled: 'Trois 6 consécutifs ! Tour annulé.',
    turnCancelled: 'Tour annulé. Il faut pouvoir jouer tous les dés.',
    passTurn: 'Passer le tour',
    pendingDice: 'Dés en attente',
    africanTurnRule: 'Relancez après chaque 6, puis jouez les dés dans l’ordre des lancers. Si un dé est injouable, tous les coups du tour sont annulés. Les captures dépendent de la position finale des pions. Vous pouvez passer si vos seuls coups amènent un pion au centre.',
    extraRollSix: 'Bonus 6 ! Vous gagnez une relance.',
    extraRollCapture: 'Capture réussie ! Vous gagnez une relance.',
    extraRollFinish: 'Pion arrivé au centre ! Vous gagnez une relance.',
    prisonCampLabel: 'Prison du Camp',
    prisonEmpty: 'Aucun prisonnier',
    releasePrisonerPrompt: 'Libérer (6)',
    blockadeBadge: 'Barrière',
    safeSquareBadge: 'Protégée',
    turnLabel: 'Tour',
    forfeitedLabel: 'Abandon',
    forfeitBtn: 'Abandonner',
    victoryTitle: 'PARTIE TERMINÉE !',
    winnerAnnouncement: 'remporte la victoire !',
    playAgain: 'Rejouer',
    returnHome: 'Menu Principal',
    choosePawnModalTitle: 'Choisir l’action à exécuter',
    actionExitBase: 'Sortir de la base (6)',
    actionReleasePrisoner: 'Libérer de la prison (6)',
    actionMovePawn: 'Avancer de',
    colorNames: {
      RED: 'Rouge',
      GREEN: 'Vert',
      YELLOW: 'Jaune',
      BLUE: 'Bleu',
    },
  },
  en: {
    appTitle: 'LUDO ROYAL & PRISON',
    appSubtitle: 'Tactical Board • Single-Device & Local LAN',
    resumeSavedMatch: 'Resume Saved Match',
    singleDeviceMode: 'Pass & Play',
    computerMode: 'Vs. Computer',
    lanMode: 'LAN Multiplayer',
    lanModeDesc: 'Play over the same Wi-Fi or hotspot',
    rulesGuide: 'Game Rules',
    languageLabel: 'Language',
    rulesetLabel: 'Ruleset Version',
    standardRuleset: 'Standard Ludo (Classic)',
    standardRulesetDesc: '8 protected squares (stars/starts), capture returns to base, no blockades.',
    africanRuleset: 'African Ludo',
    africanRulesetDesc: 'No safe squares or extra rolls for captures. Prisons and blockades (2+ allied pawns). Roll a six to free a prisoner.',
    africanAlliedBlockadeRule: 'A pawn can land on and join its own blockade, then leave on a later roll. It cannot jump over the blockade.',
    blockadeStartSquareRule: 'You cannot form a blockade on an active opponent’s starting square. A single pawn can occupy it.',
    africanFinishBonusRule: 'Reaching the center grants no extra roll.',
    directFinishFromLaneDescription: 'Once a pawn lands in its colored lane, it stays on that square until it rolls the exact number needed to reach the center.',
    customRuleset: 'Custom Ludo',
    customRulesetDesc: 'Choose the rules, extra rolls, win condition, and turn timer for your match.',
    customRuleLabels: {
      exitOnSix: 'Require a six to leave the base',
      safeSquares: 'Safe squares (starts and stars)',
      blockades: 'Blockades (2 or more allied pawns)',
      blockadesBlockAlliedPassage: 'Block passage through your own blockades',
      captures: 'Captures',
      prisons: 'Prisons (release on a six)',
      extraRollOnSix: 'Extra roll after a six',
      extraRollOnCapture: 'Extra roll after a capture',
      extraRollOnFinish: 'Extra roll after finishing a pawn',
      exactFinish: 'Require an exact roll to finish',
      directFinishFromLane: 'Finish in one move from the colored lane',
    },
    winModeLabel: 'Win Condition',
    classicWin: 'Immediate Win (First to 4 Pawns)',
    fullRankingWin: 'Full Ranking (1st, 2nd, 3rd)',
    turnTimerLabel: 'Per-Turn Timer',
    timerOff: 'Disabled',
    playersTitle: 'Players',
    diagonalPairsLabel: 'Two-color duel',
    diagonalPairsDescription: 'Two players with eight pawns each. One plays red and yellow, the other green and blue. Use each roll for either of your colors.',
    addPlayer: '+ Add Player',
    removePlayer: 'Remove',
    humanSeat: 'Human',
    aiEasy: 'AI Easy',
    aiNormal: 'AI Normal',
    aiHard: 'AI Hard',
    startMatch: 'Start Match',
    back: 'Back',
    lanHostTab: 'Host Lobby',
    lanJoinTab: 'Join Lobby',
    createLobby: 'Open LAN Lobby',
    roomCodeLabel: 'Room Code',
    hostIpLabel: 'Host LAN Address',
    discoveredLobbies: 'Discovered Local Network Lobbies',
    noLobbiesFound: 'Scanning local Wi-Fi for active lobbies...',
    joinByIpOrCode: 'Host IP Address (e.g. 192.168.1.42:4568 or 127.0.0.1:4568)',
    connectBtn: 'Join Lobby',
    waitingForPlayers: 'Waiting for players (min. 2)...',
    connectedPlayers: 'Players in Lobby',
    rollDice: 'ROLL DICE',
    rolling: 'Rolling...',
    settingsLabel: 'Settings',
    boardStyleLabel: 'Board',
    boardStyleClassic: 'Classic',
    boardStyleCoast: 'Tidal Coast',
    boardStyleCourt: 'Royal Court',
    boardStyleArcade: 'Retro Arcade',
    boardStyleGarden: 'Floating Garden',
    boardStyleCandy: 'Candy Kitchen',
    boardDefaultsHint: 'Each board comes with matching controls and pawns. You can change either below.',
    restoreBoardDefaults: 'Restore board defaults',
    controlStyleLabel: 'Player controls',
    controlStyleClassic: 'Classic',
    controlStyleHarbor: 'Harbor',
    controlStyleCrest: 'Crest',
    controlStyleConsole: 'Console',
    controlStyleMeadow: 'Meadow',
    controlStyleSugar: 'Confectionery',
    pawnStyleLabel: 'Pawn style',
    pawnStyleSailor: 'Sailors',
    pawnStyleRoyal: 'Royal figures',
    pawnStylePin: 'Pins',
    pawnStyleSprout: 'Sprouts',
    pawnStyleJelly: 'Jellies',
    pawnStyleSculpted: 'Sculpted 3D',
    pawnStyleOriginal: 'Original',
    pawnSpeedLabel: 'Pawn movement speed',
    pawnSpeedSlow: 'Slow',
    pawnSpeedNormal: 'Normal',
    pawnSpeedFast: 'Fast',
    selectPawnPrompt: 'Tap a highlighted pawn (or prisoner) to move',
    thirdSixPenaltyLabel: 'Third-six penalty',
    thirdSixPenaltyDescription: 'Off by default. When enabled, a third consecutive six cancels that roll and ends the turn.',
    thirdSixCancelled: 'Three consecutive 6s! Third roll cancelled, turn ends.',
    africanThirdSixCancelled: 'Three consecutive 6s! Turn cancelled.',
    turnCancelled: 'Turn cancelled. Every die must be playable.',
    passTurn: 'Pass turn',
    pendingDice: 'Pending dice',
    africanTurnRule: 'Roll again after each six, then play the dice in the order you rolled them. If a die cannot be played, all moves that turn are undone. Captures depend on where pawns finish the turn. You can pass if your only moves would bring a pawn to the center.',
    extraRollSix: 'Rolled a 6! Extra roll granted.',
    extraRollCapture: 'Capture! Extra roll granted.',
    extraRollFinish: 'Pawn reached the center! Extra roll granted.',
    prisonCampLabel: 'Camp Prison',
    prisonEmpty: 'No prisoners',
    releasePrisonerPrompt: 'Release (6)',
    blockadeBadge: 'Blockade',
    safeSquareBadge: 'Safe',
    turnLabel: 'Turn',
    forfeitedLabel: 'Forfeited',
    forfeitBtn: 'Forfeit',
    victoryTitle: 'MATCH COMPLETE!',
    winnerAnnouncement: 'wins the match!',
    playAgain: 'Play Again',
    returnHome: 'Main Menu',
    choosePawnModalTitle: 'Choose Action to Execute',
    actionExitBase: 'Exit Base (6)',
    actionReleasePrisoner: 'Release from Prison (6)',
    actionMovePawn: 'Move forward',
    colorNames: {
      RED: 'Red',
      GREEN: 'Green',
      YELLOW: 'Yellow',
      BLUE: 'Blue',
    },
  },
};
