import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { createMatch } from '../../engine/moves';
import { LegalAction, Match } from '../../engine/types';
import { Translations } from '../../i18n/translations';
import { DiceControl } from '../components/DiceControl';
import { LudoBoard } from '../components/LudoBoard';
import { PawnToken } from '../components/PawnToken';
import { PrisonCamp } from '../components/PrisonCamp';
import { TabletopBackdrop } from '../components/TabletopBackdrop';
import { TactileButton } from '../components/TactileButton';
import { feedback, useFeedbackSettings } from '../feedback/feedback';
import { THEME } from '../theme/tokens';

interface DesignSandboxScreenProps {
  t: Translations;
  onBack: () => void;
}

export const DesignSandboxScreen: React.FC<DesignSandboxScreenProps> = ({
  t,
  onBack,
}) => {
  const { settings, updateSettings } = useFeedbackSettings();
  const [diceVal, setDiceVal] = useState<number>(6);
  const [isRolling, setIsRolling] = useState(false);
  const [sixStreak, setSixStreak] = useState(1);
  const [tokenStateIdx, setTokenStateIdx] = useState(0);
  const [prisonerCount, setPrisonerCount] = useState(1);
  const [rescueReady, setRescueReady] = useState(false);

  const tokenStates = [
    { label: 'Idle', isSelectable: false, count: 1, isBlockade: false },
    { label: 'Selectable', isSelectable: true, count: 1, isBlockade: false },
    { label: 'Stacked (×2)', isSelectable: false, count: 2, isBlockade: false },
    { label: 'Blockade', isSelectable: true, count: 2, isBlockade: true },
  ];
  const currentTokenState = tokenStates[tokenStateIdx];

  const mockMatch: Match = useMemo(() => {
    const m = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'CUSTOM_PRISON',
      winMode: 'CLASSIC',
      turnTimeoutSeconds: null,
      players: [
        { name: 'Red', color: 'RED', type: 'HUMAN' },
        { name: 'Blue', color: 'BLUE', type: 'HUMAN' },
      ],
    });
    for (let i = 0; i < prisonerCount; i++) {
      m.players[1].pawns[i].state = 'PRISONER';
      m.players[1].pawns[i].prisonCampOwnerId = m.players[0].id;
    }
    return m;
  }, [prisonerCount]);

  const mockRescueActions: LegalAction[] = rescueReady
    ? mockMatch.players[1].pawns
        .filter((p) => p.state === 'PRISONER')
        .map((p) => ({
          type: 'RELEASE_PRISONER',
          pawnId: p.id,
          fromCampPlayerId: mockMatch.players[0].id,
          targetProgress: -1,
        }))
    : [];

  const handleMockRoll = () => {
    if (isRolling) return;
    setIsRolling(true);
    setTimeout(() => {
      const next = Math.floor(Math.random() * 6) + 1;
      setDiceVal(next);
      setSixStreak((s) => (next === 6 ? Math.min(3, s + 1) : 0));
      setIsRolling(false);
    }, 380);
  };

  return (
    <TabletopBackdrop>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <TactileButton
            label={`← ${t.back}`}
            variant="walnut"
            compact
            onPress={onBack}
          />
          <Text style={styles.headerTitle}>UI Craft Sandbox</Text>
        </View>

        {/* Audio & Haptics Toggles */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Audio & Haptics Controls</Text>
          <View style={styles.row}>
            <TactileButton
              label={`SFX: ${settings.sfxEnabled ? 'ON' : 'OFF'}`}
              variant={settings.sfxEnabled ? 'brass' : 'walnut'}
              compact
              onPress={() =>
                updateSettings({ sfxEnabled: !settings.sfxEnabled })
              }
            />
            <TactileButton
              label={`Music: ${settings.musicEnabled ? 'ON' : 'OFF'}`}
              variant={settings.musicEnabled ? 'brass' : 'walnut'}
              compact
              onPress={() =>
                updateSettings({ musicEnabled: !settings.musicEnabled })
              }
            />
            <TactileButton
              label={`Haptics: ${settings.hapticsEnabled ? 'ON' : 'OFF'}`}
              variant={settings.hapticsEnabled ? 'brass' : 'walnut'}
              compact
              onPress={() =>
                updateSettings({ hapticsEnabled: !settings.hapticsEnabled })
              }
            />
          </View>
        </View>

        {/* 1. Sculpted PawnToken Inspector */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            1. Sculpted PawnToken ({currentTokenState.label})
          </Text>
          <View style={styles.tokenRow}>
            {(['RED', 'GREEN', 'YELLOW', 'BLUE'] as const).map((col) => (
              <PawnToken
                key={col}
                color={col}
                size={38}
                isSelectable={currentTokenState.isSelectable}
                count={currentTokenState.count}
                isBlockade={currentTokenState.isBlockade}
                onPress={() =>
                  setTokenStateIdx((i) => (i + 1) % tokenStates.length)
                }
              />
            ))}
          </View>
          <TactileButton
            label="Cycle Token State"
            variant="cream"
            compact
            onPress={() =>
              setTokenStateIdx((i) => (i + 1) % tokenStates.length)
            }
          />
        </View>

        {/* 2. Ivory DiceControl */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>2. Ivory DiceControl</Text>
          <DiceControl
            diceValue={diceVal}
            activeColor="RED"
            canRoll={!isRolling}
            isRolling={isRolling}
            consecutiveSixes={sixStreak}
            statusMessage="Tap die or button to test 480ms tumble"
            onRoll={handleMockRoll}
            t={t}
          />
        </View>

        {/* 3. Recessed PrisonCamp */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>3. Recessed PrisonCamp</Text>
          <PrisonCamp
            campOwner={mockMatch.players[0]}
            match={mockMatch}
            legalActions={mockRescueActions}
            onSelectAction={() => {
              feedback.playSfx('prison_release');
              feedback.triggerHaptic('success');
              setPrisonerCount((c) => Math.max(0, c - 1));
            }}
            t={t}
          />
          <View style={styles.row}>
            <TactileButton
              label="Capture Enemy"
              variant="walnut"
              compact
              onPress={() => {
                feedback.playSfx('prison_lock');
                feedback.triggerHaptic('medium');
                setPrisonerCount((c) => Math.min(4, c + 1));
              }}
            />
            <TactileButton
              label={rescueReady ? 'Rescue: ON' : 'Rescue: OFF'}
              variant={rescueReady ? 'brass' : 'cream'}
              compact
              onPress={() => setRescueReady((r) => !r)}
            />
            <TactileButton
              label="Clear"
              variant="crimson"
              compact
              onPress={() => setPrisonerCount(0)}
            />
          </View>
        </View>

        {/* 4. Walnut LudoBoard Preview */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>4. Walnut LudoBoard</Text>
          <LudoBoard
            match={mockMatch}
            boardSize={300}
            legalActions={[]}
            onSelectAction={() => {}}
            onSelectMultipleActions={() => {}}
          />
        </View>
      </ScrollView>
    </TabletopBackdrop>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 18,
    gap: 14,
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
  card: {
    backgroundColor: THEME.cardSurface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: THEME.cardBorder,
    borderBottomWidth: 4,
    borderBottomColor: THEME.dieLip,
    padding: 16,
    gap: 12,
  },
  cardTitle: {
    color: THEME.textOnCream,
    fontSize: 14,
    fontWeight: '900',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tokenRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: THEME.boardIvory,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.cardBorder,
  },
});
