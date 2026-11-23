import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Match } from '../../engine/types';
import { Language, TRANSLATIONS } from '../../i18n/translations';
import { LudoHeader } from '../components/LudoHeader';
import { LudoWoodSign } from '../components/LudoWoodSign';
import { PawnSettings } from '../components/PawnSettings';
import { TabletopBackdrop } from '../components/TabletopBackdrop';
import { TactileButton } from '../components/TactileButton';
import { feedback, useFeedbackSettings } from '../feedback/feedback';

interface HomeScreenProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  savedMatch: Match | null;
  onResumeSavedMatch: () => void;
  onSelectSingleDevice: (vsComputer: boolean) => void;
  onSelectLanMode: () => void;
  onSelectRulesGuide: () => void;
  onOpenSandbox?: () => void;
}

const MODE_TILES = {
  computer: {
    art: require('../../../assets/modes/computer.png'),
    face: ['#FFF178', '#FFCE36', '#FA9A28'],
    base: '#A84C0B',
    edge: '#6E3610',
  },
  shared: {
    art: require('../../../assets/modes/shared.png'),
    face: ['#BEFF7B', '#75DF4D', '#39B548'],
    base: '#187234',
    edge: '#104A28',
  },
  lan: {
    art: require('../../../assets/modes/lan.png'),
    face: ['#DEAFFD', '#B375ED', '#8545D3'],
    base: '#522288',
    edge: '#311653',
  },
  rules: {
    art: require('../../../assets/modes/rules.png'),
    face: ['#BAECFF', '#79C8EE', '#4B9ED4'],
    base: '#235F90',
    edge: '#153B60',
  },
} as const;

function ModeTile({ mode, label, onPress, hint }: {
  mode: keyof typeof MODE_TILES;
  label: string;
  onPress: () => void;
  hint?: string;
}) {
  const tile = MODE_TILES[mode];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={() => {
        feedback.playSfx('ui_card_toggle');
        feedback.triggerHaptic('light');
        onPress();
      }}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: tile.base, borderColor: tile.edge },
        pressed && styles.tilePressed,
      ]}
    >
      <LinearGradient colors={tile.face} style={styles.tileFace}>
        <Image accessible={false} source={tile.art} resizeMode="contain" fadeDuration={0} style={styles.tileArt} />
        <View style={[styles.tileLabelStrip, { backgroundColor: tile.edge }]}>
          <Text style={styles.tileLabel}>{label}</Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  language,
  onChangeLanguage,
  savedMatch,
  onResumeSavedMatch,
  onSelectSingleDevice,
  onSelectLanMode,
  onSelectRulesGuide,
  onOpenSandbox,
}) => {
  const { width } = useWindowDimensions();
  const t = TRANSLATIONS[language];
  const { settings, updateSettings } = useFeedbackSettings();
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const signWidth = Math.min(width - 32, 320);

  return (
    <TabletopBackdrop>
      <LudoHeader
        playerName={t.appTitle}
        showBack={false}
        settingsLabel={t.settingsLabel}
        onSettings={() => {
          feedback.playSfx('ui_card_toggle');
          setShowSettingsModal(true);
        }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sign}>
          <LudoWoodSign width={signWidth} />
        </View>
        {savedMatch && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.resumeSavedMatch}
            onPress={onResumeSavedMatch}
            style={({ pressed }) => [styles.resumePlaque, pressed && styles.controlPressed]}
          >
            <View style={styles.modeCopy}>
              <Text style={styles.resumeTitle}>{t.resumeSavedMatch}</Text>
              <Text style={styles.resumeSub} numberOfLines={2}>
                {t.turnLabel} #{savedMatch.turnNumber} • {savedMatch.players.map((p) => p.name).join(', ')}
              </Text>
            </View>
            <Text style={styles.resumeIcon}>▶</Text>
          </Pressable>
        )}

        <View style={styles.tileRow}>
          <ModeTile mode="computer" label={t.computerMode} onPress={() => onSelectSingleDevice(true)} />
          <ModeTile mode="shared" label={t.singleDeviceMode} onPress={() => onSelectSingleDevice(false)} />
        </View>
        <View style={styles.tileRow}>
          <ModeTile mode="lan" label={t.lanMode} hint={t.lanModeDesc} onPress={onSelectLanMode} />
          <ModeTile mode="rules" label={t.rulesGuide} onPress={onSelectRulesGuide} />
        </View>

        {onOpenSandbox && (
          <Pressable accessibilityRole="button" onPress={onOpenSandbox} style={styles.utilityButton}>
            <Text style={styles.utilityText}>UI Sandbox</Text>
          </Pressable>
        )}
      </ScrollView>

      {/* Settings Modal */}
      <Modal
        visible={showSettingsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t.settingsLabel}</Text>
            <ScrollView
              style={styles.modalScroll}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalCardContent}
            >
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionLabel}>Language / Langue</Text>
                <View style={styles.modalBtnRow}>
                  {(['fr', 'en'] as const).map((lang) => (
                    <Pressable
                      key={lang}
                      onPress={() => onChangeLanguage(lang)}
                      style={[
                        styles.modalOptionBtn,
                        language === lang && styles.modalOptionActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.modalOptionText,
                          language === lang && styles.modalOptionTextActive,
                        ]}
                      >
                        {lang === 'fr' ? 'Français' : 'English'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.modalSection}>
                <Text style={styles.modalSectionLabel}>Sound & Vibration</Text>
                <View style={styles.modalBtnRow}>
                  {(
                    [
                      { key: 'sfxEnabled', label: 'Sound FX' },
                      { key: 'musicEnabled', label: 'Music' },
                      { key: 'hapticsEnabled', label: 'Vibration' },
                    ] as const
                  ).map((item) => {
                    const active = settings[item.key];
                    return (
                      <Pressable
                        key={item.key}
                        onPress={() => updateSettings({ [item.key]: !active })}
                        style={[
                          styles.modalOptionBtn,
                          active && styles.modalOptionActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.modalOptionText,
                            active && styles.modalOptionTextActive,
                          ]}
                        >
                          {item.label}: {active ? 'ON' : 'OFF'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <PawnSettings t={t} />
            </ScrollView>
            <View style={styles.modalFooter}>
              <TactileButton
                label={t.back}
                variant="brass"
                compact
                onPress={() => setShowSettingsModal(false)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </TabletopBackdrop>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 12,
    maxWidth: 448,
    width: '100%',
    alignSelf: 'center',
  },
  sign: { alignItems: 'center' },
  tileRow: { flexDirection: 'row', gap: 12 },
  tile: {
    flex: 1,
    minWidth: 0,
    aspectRatio: 1,
    borderWidth: 1.5,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingBottom: 6,
  },
  tilePressed: { paddingBottom: 2, paddingTop: 4 },
  tileFace: {
    flex: 1,
    borderRadius: 13,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: '#FFFFFF70',
    overflow: 'hidden',
  },
  tileArt: {
    flex: 1,
    alignSelf: 'center',
    width: '90%',
    marginTop: 4,
    marginBottom: 3,
  },
  tileLabelStrip: {
    minHeight: 30,
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  tileLabel: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '900',
  },
  modeCopy: { flex: 1, minWidth: 0, gap: 3 },
  controlPressed: { opacity: 0.75 },
  resumePlaque: {
    minHeight: 54,
    backgroundColor: '#192F55',
    borderColor: '#465C7E',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  resumeTitle: { color: '#FFE0A3', fontSize: 14, fontWeight: '800' },
  resumeSub: { color: '#CCD9ED', fontSize: 12 },
  resumeIcon: { color: '#FFE0A3', fontSize: 16 },
  utilityButton: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center', alignSelf: 'center' },
  utilityText: { color: '#AAC1E4', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '100%',
    flexGrow: 0,
    backgroundColor: '#162C6E',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#3B82F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
  },
  modalScroll: { flexGrow: 0, flexShrink: 1 },
  modalCardContent: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 16,
  },
  modalFooter: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  modalTitle: {
    marginTop: 16,
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  modalSection: {
    gap: 8,
  },
  modalSectionLabel: {
    color: '#A5BBE6',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  modalBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalOptionBtn: {
    flex: 1,
    minWidth: 80,
    backgroundColor: '#102254',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#28468E',
    alignItems: 'center',
  },
  modalOptionActive: {
    backgroundColor: '#FFB800',
    borderColor: '#FFD54F',
  },
  modalOptionText: {
    color: '#E0E7FF',
    fontSize: 12,
    fontWeight: '800',
  },
  modalOptionTextActive: {
    color: '#1E293B',
    fontWeight: '900',
  },
});
