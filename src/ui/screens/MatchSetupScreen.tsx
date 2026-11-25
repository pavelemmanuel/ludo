import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DIAGONAL_PAIR_LEADS, getPlayerColors, OPPOSITE_PLAYER_COLOR, PLAYER_COLORS, RULESET_IDS } from '../../engine/rulesets';
import {
  CreateMatchParams,
  CustomRules,
  PlayerSetup,
  PlayerType,
  RulesetId,
  WinMode,
} from '../../engine/types';
import { getRulesetLabel, Translations } from '../../i18n/translations';
import { CustomRulesSettings } from '../components/CustomRulesSettings';
import { LudoHeader } from '../components/LudoHeader';
import { TabletopBackdrop } from '../components/TabletopBackdrop';
import { TactileButton } from '../components/TactileButton';
import { RuleSwitch, ThirdSixSetting } from '../components/ThirdSixSetting';
import { feedback } from '../feedback/feedback';
import { PLAYER_PALETTES, THEME } from '../theme/tokens';

interface MatchSetupScreenProps {
  t: Translations;
  vsComputer: boolean;
  onBack: () => void;
  onStartMatch: (params: CreateMatchParams) => void;
}

const SEAT_TYPES: PlayerType[] = ['HUMAN', 'AI_EASY', 'AI_NORMAL', 'AI_HARD'];

export const MatchSetupScreen: React.FC<MatchSetupScreenProps> = ({
  t,
  vsComputer,
  onBack,
  onStartMatch,
}) => {
  const [rulesetId, setRulesetId] = useState<RulesetId>('STANDARD');
  const [diagonalPairs, setDiagonalPairs] = useState(false);
  const [customRules, setCustomRules] = useState<Partial<CustomRules>>({});
  const [winMode, setWinMode] = useState<WinMode>('CLASSIC');
  const [thirdSixPenaltyEnabled, setThirdSixPenaltyEnabled] = useState(false);
  const [turnTimeoutSeconds, setTurnTimeoutSeconds] = useState<number | null>(
    null
  );
  const [players, setPlayers] = useState<PlayerSetup[]>([
    { name: 'Joueur 1', color: 'RED', type: 'HUMAN' },
    { name: 'Joueur 2', color: OPPOSITE_PLAYER_COLOR.RED, type: vsComputer ? 'AI_NORMAL' : 'HUMAN' },
  ]);
  const visiblePlayers = diagonalPairs
    ? DIAGONAL_PAIR_LEADS.map((color, index) => ({ ...players[index], color }))
    : players;

  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    feedback.playSfx('ui_sheet_open');
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [slideAnim]);

  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [28, 0],
  });

  const handleAddPlayer = () => {
    if (players.length >= 4) return;
    feedback.triggerHaptic('light');
    feedback.playSfx('ui_card_toggle', { pitchJitter: true });
    const usedColors = new Set(players.map((p) => p.color));
    const nextColor =
      PLAYER_COLORS.find((c) => !usedColors.has(c)) || 'YELLOW';
    setPlayers([
      ...players,
      {
        name: `Joueur ${players.length + 1}`,
        color: nextColor,
        type: 'AI_NORMAL',
      },
    ]);
  };

  const handleRemovePlayer = (index: number) => {
    if (players.length <= 2) return;
    feedback.triggerHaptic('light');
    feedback.playSfx('ui_card_toggle');
    const next = players.filter((_, idx) => idx !== index);
    if (!next.some((p) => p.type === 'HUMAN')) {
      next[0] = { ...next[0], type: 'HUMAN' };
    }
    if (next.length === 2) {
      next[1] = { ...next[1], color: OPPOSITE_PLAYER_COLOR[next[0].color] };
    }
    setPlayers(next);
  };

  const handleCycleSeatType = (index: number) => {
    feedback.triggerHaptic('light');
    feedback.playSfx('ui_card_toggle', { pitchJitter: true });
    const current = players[index].type;
    const nextType =
      SEAT_TYPES[(SEAT_TYPES.indexOf(current) + 1) % SEAT_TYPES.length];
    const next = [...players];
    next[index] = { ...next[index], type: nextType };
    if (!next.slice(0, visiblePlayers.length).some((p) => p.type === 'HUMAN')) {
      next[index].type = 'HUMAN';
    }
    setPlayers(next);
  };

  const handleCycleColor = (index: number) => {
    feedback.triggerHaptic('light');
    feedback.playSfx('ui_card_toggle', { pitchJitter: true });
    const currentColor = players[index].color;
    const nextColor =
      PLAYER_COLORS[
        (PLAYER_COLORS.indexOf(currentColor) + 1) % PLAYER_COLORS.length
      ];
    const next = [...players];
    if (next.length === 2) {
      const otherIndex = 1 - index;
      next[index] = { ...next[index], color: nextColor };
      next[otherIndex] = { ...next[otherIndex], color: OPPOSITE_PLAYER_COLOR[nextColor] };
      setPlayers(next);
      return;
    }
    const otherIdx = next.findIndex(
      (p, idx) => idx !== index && p.color === nextColor
    );
    if (otherIdx !== -1) {
      next[otherIdx] = { ...next[otherIdx], color: currentColor };
    }
    next[index] = { ...next[index], color: nextColor };
    setPlayers(next);
  };

  const getSeatLabel = (type: PlayerType) => {
    if (type === 'HUMAN') return t.humanSeat;
    if (type === 'AI_EASY') return t.aiEasy;
    if (type === 'AI_NORMAL') return t.aiNormal;
    return t.aiHard;
  };

  return (
    <TabletopBackdrop>
      <LudoHeader
        playerName="Player 340"
        coins={1250}
        showBack={true}
        showSettings={false}
        onBack={() => {
          feedback.playSfx('ui_sheet_close');
          onBack();
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View
          style={{
            gap: 14,
            opacity: slideAnim,
            transform: [{ translateX }],
          }}
        >

          {/* Ruleset Cardstock Sheet */}
          <View style={styles.cardstockSheet}>
            <Text style={styles.sectionTitle}>{t.rulesetLabel}</Text>
            <View style={styles.optionsCol}>
              {RULESET_IDS.map((id) => {
                const active = rulesetId === id;
                const description = { STANDARD: t.standardRulesetDesc, AFRICAN: t.africanRulesetDesc, CUSTOM: t.customRulesetDesc }[id];
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="radio"
                    accessibilityLabel={getRulesetLabel(t, id)}
                    accessibilityState={{ checked: active }}
                    onPress={() => {
                      feedback.triggerHaptic('light');
                      feedback.playSfx('ui_card_toggle');
                      setRulesetId(id);
                    }}
                    style={[
                      styles.rulesetOption,
                      active && styles.rulesetOptionActive,
                    ]}
                  >
                    <Text style={styles.rulesetOptionTitle}>
                      {active ? '◉ ' : '○ '}
                      {getRulesetLabel(t, id)}
                    </Text>
                    <Text style={styles.rulesetOptionDesc}>{description}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Win Mode & Timer Cardstock Sheet */}
          <View style={styles.cardstockSheet}>
            {rulesetId === 'CUSTOM' && (
              <CustomRulesSettings t={t} value={customRules} onChange={(changes) => setCustomRules((rules) => ({ ...rules, ...changes }))} />
            )}
            <Text style={styles.sectionTitle}>{t.winModeLabel}</Text>
            <View style={styles.rowBtns}>
              {(['CLASSIC', 'FULL_RANKING'] as const).map((wm) => {
                const active = winMode === wm;
                return (
                  <Pressable
                    key={wm}
                    onPress={() => {
                      feedback.triggerHaptic('light');
                      feedback.playSfx('ui_card_toggle');
                      setWinMode(wm);
                    }}
                    style={[
                      styles.toggleChip,
                      active && styles.toggleChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.toggleChipText,
                        active && styles.toggleChipTextActive,
                      ]}
                    >
                      {wm === 'CLASSIC' ? t.classicWin : t.fullRankingWin}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 8 }]}>
              {t.turnTimerLabel}
            </Text>
            <View style={styles.rowBtns}>
              {[null, 15, 30, 45].map((sec) => {
                const active = turnTimeoutSeconds === sec;
                return (
                  <Pressable
                    key={String(sec)}
                    onPress={() => {
                      feedback.triggerHaptic('light');
                      feedback.playSfx('ui_card_toggle');
                      setTurnTimeoutSeconds(sec);
                    }}
                    style={[
                      styles.toggleChip,
                      active && styles.toggleChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.toggleChipText,
                        active && styles.toggleChipTextActive,
                      ]}
                    >
                      {sec === null ? t.timerOff : `${sec}s`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <ThirdSixSetting t={t} enabled={thirdSixPenaltyEnabled} onChange={setThirdSixPenaltyEnabled} />
          </View>

          {/* Player Roster Cardstock Sheet */}
          <View style={styles.cardstockSheet}>
            <RuleSwitch
              label={t.diagonalPairsLabel}
              description={t.diagonalPairsDescription}
              enabled={diagonalPairs}
              onChange={(enabled) => {
                if (enabled && !players.slice(0, 2).some(({ type }) => type === 'HUMAN')) {
                  setPlayers([{ ...players[0], type: 'HUMAN' }, ...players.slice(1)]);
                }
                setDiagonalPairs(enabled);
              }}
            />
            <View style={styles.rosterHeader}>
              <Text style={styles.sectionTitle}>{t.playersTitle}</Text>
              {!diagonalPairs && players.length < 4 && (
                <TactileButton
                  label={t.addPlayer}
                  variant="brass"
                  compact
                  onPress={handleAddPlayer}
                />
              )}
            </View>

            {visiblePlayers.map((pl, idx) => {
              const palette = PLAYER_PALETTES[pl.color];
              return (
                <View key={idx} style={styles.playerRow}>
                  {diagonalPairs ? (
                    <View style={styles.colorPair} accessibilityLabel={getPlayerColors(pl.color, 'DIAGONAL_PAIRS').map((color) => t.colorNames[color]).join(', ')}>
                      {getPlayerColors(pl.color, 'DIAGONAL_PAIRS').map((color) => (
                        <Text key={color} style={[styles.pairSymbol, { color: PLAYER_PALETTES[color].dark }]}>{PLAYER_PALETTES[color].symbol}</Text>
                      ))}
                    </View>
                  ) : <Pressable
                    onPress={() => handleCycleColor(idx)}
                    style={[
                      styles.colorBtn,
                      {
                        backgroundColor: palette.primary,
                        borderColor: palette.dark,
                      },
                    ]}
                  >
                    <Text style={styles.colorBtnSymbol}>{palette.symbol}</Text>
                  </Pressable>}

                  <TextInput
                    value={pl.name}
                    onChangeText={(txt) => {
                      const next = [...players];
                      next[idx] = { ...next[idx], name: txt };
                      setPlayers(next);
                    }}
                    style={styles.nameInput}
                    placeholder={`Player ${idx + 1}`}
                    placeholderTextColor={THEME.textMuted}
                  />

                  <Pressable
                    onPress={() => handleCycleSeatType(idx)}
                    style={styles.seatTypeBtn}
                  >
                    <Text style={styles.seatTypeText}>
                      {getSeatLabel(pl.type)}
                    </Text>
                  </Pressable>

                  {!diagonalPairs && players.length > 2 && (
                    <Pressable
                      onPress={() => handleRemovePlayer(idx)}
                      style={styles.removeBtn}
                    >
                      <Text style={styles.removeBtnText}>✕</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>

          <TactileButton
            label={t.startMatch}
            variant="brass"
            onPress={() =>
              onStartMatch({
                playMode: 'SINGLE_DEVICE',
                seatMode: diagonalPairs ? 'DIAGONAL_PAIRS' : undefined,
                rulesetId,
                winMode,
                turnTimeoutSeconds,
                thirdSixPenaltyEnabled,
                customRules: rulesetId === 'CUSTOM' ? customRules : undefined,
                players: visiblePlayers,
              })
            }
          />
        </Animated.View>
      </ScrollView>
    </TabletopBackdrop>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 18,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    color: THEME.textOnDark,
    fontSize: 20,
    fontWeight: '900',
  },
  cardstockSheet: {
    backgroundColor: THEME.cardSurface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: THEME.cardBorder,
    borderBottomWidth: 4,
    borderBottomColor: THEME.dieLip,
    padding: 16,
    gap: 10,
  },
  sectionTitle: {
    color: THEME.textOnCream,
    fontSize: 14,
    fontWeight: '900',
  },
  optionsCol: {
    gap: 8,
  },
  rulesetOption: {
    backgroundColor: THEME.boardIvory,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: THEME.cardBorder,
    padding: 12,
    gap: 4,
  },
  rulesetOptionActive: {
    borderColor: THEME.brass,
    backgroundColor: PLAYER_PALETTES.YELLOW.softTint,
  },
  rulesetOptionTitle: {
    color: THEME.textOnCream,
    fontSize: 14,
    fontWeight: '800',
  },
  rulesetOptionDesc: {
    color: THEME.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  rowBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toggleChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: THEME.cardBorder,
    backgroundColor: THEME.boardIvory,
  },
  toggleChipActive: {
    borderColor: THEME.brassLip,
    backgroundColor: THEME.brass,
  },
  toggleChipText: {
    color: THEME.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  toggleChipTextActive: {
    color: THEME.textOnCream,
    fontWeight: '900',
  },
  rosterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  colorPair: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pairSymbol: { fontSize: 15 },
  colorBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorBtnSymbol: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  nameInput: {
    flex: 1,
    backgroundColor: THEME.dieIvory,
    borderColor: THEME.cardBorder,
    borderWidth: 1.5,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
    color: THEME.textOnCream,
    fontSize: 13,
    fontWeight: '700',
  },
  seatTypeBtn: {
    backgroundColor: THEME.walnut,
    borderWidth: 1,
    borderColor: THEME.walnutLip,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 9,
  },
  seatTypeText: {
    color: THEME.brassHighlight,
    fontSize: 12,
    fontWeight: '800',
  },
  removeBtn: {
    backgroundColor: PLAYER_PALETTES.RED.softTint,
    borderWidth: 1,
    borderColor: PLAYER_PALETTES.RED.primary,
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnText: {
    color: PLAYER_PALETTES.RED.primary,
    fontSize: 13,
    fontWeight: '900',
  },
});
