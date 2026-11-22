export type Language = 'fr' | 'en';

export interface Translations {
  appTitle: string;
  appSubtitle: string;
  resumeSavedMatch: string;
  singleDeviceMode: string;
  singleDeviceDesc: string;
  lanMode: string;
  lanModeDesc: string;
  rulesGuide: string;
  languageLabel: string;
  rulesetLabel: string;
  standardRuleset: string;
  standardRulesetDesc: string;
  customPrisonRuleset: string;
  customPrisonRulesetDesc: string;
  winModeLabel: string;
  classicWin: string;
  fullRankingWin: string;
  turnTimerLabel: string;
  timerOff: string;
  playersTitle: string;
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
  selectPawnPrompt: string;
  noLegalMove: string;
  thirdSixCancelled: string;
  extraRollSix: string;
  extraRollCapture: string;
  extraRollFinish: string;
  prisonCampLabel: string;
  prisonEmpty: string;
  releasePrisonerPrompt: string;
  blockadeBadge: string;
  safeSquareBadge: string;
  turnLabel: string;
  finishedLabel: string;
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
    singleDeviceMode: 'Partie sur 1 Appareil',
    singleDeviceDesc: '2 à 4 joueurs (Pass-and-Play & IA) hors-ligne',
    lanMode: 'Multijoueur LAN (Wi-Fi / Partage)',
    lanModeDesc: 'Jouez entre téléphones et tablettes sans Internet',
    rulesGuide: 'Règlements Officiels',
    languageLabel: 'Langue',
    rulesetLabel: 'Version des Règles',
    standardRuleset: 'Ludo Standard (Classique)',
    standardRulesetDesc: '8 cases protégées (étoiles/départs), capture → retour base, sans barrières.',
    customPrisonRuleset: 'Ludo Personnalisé (Prison & Barrières)',
    customPrisonRulesetDesc: 'Aucune case protégée, capture → prison adverse, barrières (2+ pions alliés), retour à la base sur un 6.',
    winModeLabel: 'Condition de Fin',
    classicWin: 'Victoire Immédiate (1er à 4 pions)',
    fullRankingWin: 'Classement Complet (1er, 2e, 3e)',
    turnTimerLabel: 'Minuteur par Tour',
    timerOff: 'Désactivé',
    playersTitle: 'Configuration des Joueurs (2 à 4)',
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
    selectPawnPrompt: 'Touchez un pion illuminé (ou un prisonnier) à jouer',
    noLegalMove: 'Aucun coup légal disponible — tour suivant',
    thirdSixCancelled: 'Trois 6 consécutifs ! Lancer annulé, fin du tour.',
    extraRollSix: 'Bonus 6 ! Vous gagnez une relance.',
    extraRollCapture: 'Capture réussie ! Vous gagnez une relance.',
    extraRollFinish: 'Pion arrivé au centre ! Vous gagnez une relance.',
    prisonCampLabel: 'Prison du Camp',
    prisonEmpty: 'Aucun prisonnier',
    releasePrisonerPrompt: 'Libérer (6)',
    blockadeBadge: 'Barrière',
    safeSquareBadge: 'Protégée',
    turnLabel: 'Tour',
    finishedLabel: 'Arrivés',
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
    singleDeviceMode: 'Single-Device Play',
    singleDeviceDesc: '2 to 4 players (Pass-and-Play & AI) offline',
    lanMode: 'LAN Multiplayer (Wi-Fi / Hotspot)',
    lanModeDesc: 'Play across phones & tablets with zero internet',
    rulesGuide: 'Official Rules Guide',
    languageLabel: 'Language',
    rulesetLabel: 'Ruleset Version',
    standardRuleset: 'Standard Ludo (Classic)',
    standardRulesetDesc: '8 protected squares (stars/starts), capture returns to base, no blockades.',
    customPrisonRuleset: 'Custom Prison Ludo (Prisons & Blockades)',
    customPrisonRulesetDesc: 'Zero protected squares, captures imprison in captor camp, 2+ allied pawns form blockades, roll 6 to release to base.',
    winModeLabel: 'Win Condition',
    classicWin: 'Immediate Win (First to 4 Pawns)',
    fullRankingWin: 'Full Ranking (1st, 2nd, 3rd)',
    turnTimerLabel: 'Per-Turn Timer',
    timerOff: 'Disabled',
    playersTitle: 'Player Roster (2 to 4)',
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
    selectPawnPrompt: 'Tap a highlighted pawn (or prisoner) to move',
    noLegalMove: 'No legal moves available — passing turn',
    thirdSixCancelled: 'Three consecutive 6s! Third roll cancelled, turn ends.',
    extraRollSix: 'Rolled a 6! Extra roll granted.',
    extraRollCapture: 'Capture! Extra roll granted.',
    extraRollFinish: 'Pawn reached the center! Extra roll granted.',
    prisonCampLabel: 'Camp Prison',
    prisonEmpty: 'No prisoners',
    releasePrisonerPrompt: 'Release (6)',
    blockadeBadge: 'Blockade',
    safeSquareBadge: 'Safe',
    turnLabel: 'Turn',
    finishedLabel: 'Finished',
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
