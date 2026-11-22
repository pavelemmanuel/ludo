import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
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
import { TabletopBackdrop } from '../components/TabletopBackdrop';
import { TactileButton } from '../components/TactileButton';
import { feedback, useFeedbackSettings } from '../feedback/feedback';
import { getLayoutMode, PLAYER_PALETTES, THEME } from '../theme/tokens';

interface HomeScreenProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  savedMatch: Match | null;
  onResumeSavedMatch: () => void;
  onSelectSingleDevice: () => void;
  onSelectLanMode: () => void;
  onSelectRulesGuide: () => void;
  onOpenSandbox?: () => void;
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
  const { width, height } = useWindowDimensions();
  const layoutMode = getLayoutMode(width, height);
  const isTablet = layoutMode !== 'phone-portrait';
  const t = TRANSLATIONS[language];
  const { settings, updateSettings } = useFeedbackSettings();
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const enterAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enterAnim]);

  const translateY = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });

  const signWidth = Math.min(width - 32, isTablet ? 420 : 330);

  return (
    <TabletopBackdrop>
      {/* Top Header matching reference image (Back, Player 340, 1250 Coins, Settings Gear) */}
      <LudoHeader
        playerName="Player 340"
        coins={1250}
        showBack={false}
        showSettings={true}
        onSettings={() => {
          feedback.playSfx('ui_card_toggle');
          setShowSettingsModal(true);
        }}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          isTablet && styles.contentTablet,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{ gap: isTablet ? 20 : 16, opacity: enterAnim, transform: [{ translateY }] }}
        >
          {/* Wooden Plank Sign with 3D LUDO bubble letters & two 3D white dice */}
          <View style={styles.signWrapper}>
            <LudoWoodSign width={signWidth} />
          </View>

          {/* Resume Saved Match Plaque */}
          {savedMatch && (
            <View style={styles.resumePlaque}>
              <View style={{ flex: 1 }}>
                <Text style={styles.resumeTitle}>{t.resumeSavedMatch}</Text>
                <Text style={styles.resumeSub}>
                  {savedMatch.rules.rulesetId === 'CUSTOM_PRISON'
                    ? t.customPrisonRuleset
                    : t.standardRuleset}{' '}
                  • {t.turnLabel} #{savedMatch.turnNumber} •{' '}
                  {savedMatch.players.map((p) => p.name).join(', ')}
                </Text>
              </View>
              <TactileButton
                label="▶"
                variant="brass"
                compact
                onPress={onResumeSavedMatch}
              />
            </View>
          )}

          {/* Mode Cardstock Sheets */}
          <View style={[styles.modesGrid, isTablet && styles.modesGridTablet]}>
            {/* Single Device Mode */}
            <View style={[styles.arcadeCard, isTablet && styles.cardHalf]}>
              <View style={styles.cardHeaderRow}>
                <View
                  style={[
                    styles.enamelDot,
                    { backgroundColor: PLAYER_PALETTES.RED.primary },
                  ]}
                />
                <Text style={styles.cardTitle}>{t.singleDeviceMode}</Text>
              </View>
              <Text style={styles.cardDesc}>{t.singleDeviceDesc}</Text>
              <View style={styles.pillsRow}>
                <Text style={styles.tagPill}>{t.standardRuleset}</Text>
                <Text style={[styles.tagPill, styles.tagPillGold]}>
                  {t.customPrisonRuleset}
                </Text>
              </View>
              <TactileButton
                label={t.singleDeviceMode}
                variant="brass"
                onPress={onSelectSingleDevice}
                style={{ marginTop: 4 }}
              />
            </View>

            {/* LAN Multiplayer Mode */}
            <View style={[styles.arcadeCard, isTablet && styles.cardHalf]}>
              <View style={styles.cardHeaderRow}>
                <View
                  style={[
                    styles.enamelDot,
                    { backgroundColor: PLAYER_PALETTES.BLUE.primary },
                  ]}
                />
                <Text style={styles.cardTitle}>{t.lanMode}</Text>
              </View>
              <Text style={styles.cardDesc}>{t.lanModeDesc}</Text>
              <View style={styles.pillsRow}>
                <Text style={styles.tagPill}>Wi-Fi / Hotspot</Text>
                <Text style={[styles.tagPill, styles.tagPillEmerald]}>
                  iOS & Android
                </Text>
              </View>
              <TactileButton
                label={t.lanMode}
                variant="walnut"
                onPress={onSelectLanMode}
                style={{ marginTop: 4 }}
              />
            </View>
          </View>

          {/* Quick Settings & Language Pill Bar */}
          <View style={styles.quickBar}>
            <View style={styles.segmentedSlot}>
              {(['fr', 'en'] as const).map((lang) => {
                const active = language === lang;
                return (
                  <Pressable
                    key={lang}
                    onPress={() => {
                      feedback.triggerHaptic('light');
                      feedback.playSfx('ui_card_toggle', { pitchJitter: true });
                      onChangeLanguage(lang);
                    }}
                    style={[
                      styles.segmentPill,
                      active && styles.segmentPillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        active && styles.segmentTextActive,
                      ]}
                    >
                      {lang === 'fr' ? 'FR' : 'EN'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.segmentedSlot}>
              {(
                [
                  { key: 'sfxEnabled', label: 'SFX' },
                  { key: 'musicEnabled', label: 'MUS' },
                  { key: 'hapticsEnabled', label: 'VIB' },
                ] as const
              ).map((item) => {
                const active = settings[item.key];
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => {
                      feedback.triggerHaptic('light');
                      feedback.playSfx('ui_card_toggle');
                      updateSettings({ [item.key]: !active });
                    }}
                    style={[
                      styles.segmentPill,
                      active && styles.segmentPillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        active && styles.segmentTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Bottom Utility Actions */}
          <View style={styles.bottomRow}>
            <TactileButton
              label={t.rulesGuide}
              variant="cream"
              onPress={onSelectRulesGuide}
              style={{ flex: 1 }}
            />
            {onOpenSandbox && (
              <TactileButton
                label="UI Sandbox"
                variant="walnut"
                onPress={onOpenSandbox}
                style={{ flex: 0.7 }}
              />
            )}
          </View>
        </Animated.View>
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
            <Text style={styles.modalTitle}>Settings</Text>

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

            <TactileButton
              label={t.back}
              variant="brass"
              compact
              onPress={() => setShowSettingsModal(false)}
            />
          </View>
        </View>
      </Modal>
    </TabletopBackdrop>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    maxWidth: 920,
    width: '100%',
    alignSelf: 'center',
  },
  contentTablet: {
    paddingHorizontal: 28,
  },
  signWrapper: {
    alignItems: 'center',
    marginVertical: 4,
  },
  resumePlaque: {
    backgroundColor: '#162C6E',
    borderColor: '#FFB800',
    borderWidth: 2,
    borderBottomWidth: 4,
    borderBottomColor: '#0E1D4A',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  resumeTitle: {
    color: '#FFD54F',
    fontSize: 14,
    fontWeight: '900',
  },
  resumeSub: {
    color: '#E0E7FF',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.9,
  },
  modesGrid: {
    gap: 14,
  },
  modesGridTablet: {
    flexDirection: 'row',
  },
  arcadeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#D4E1F5',
    borderBottomWidth: 5,
    borderBottomColor: '#94A3B8',
    padding: 18,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  cardHalf: {
    flex: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  enamelDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  cardTitle: {
    color: '#1E293B',
    fontSize: 18,
    fontWeight: '900',
  },
  cardDesc: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPill: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    color: '#334155',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagPillGold: {
    backgroundColor: '#FFF8E1',
    borderColor: '#FFB800',
    color: '#B45309',
  },
  tagPillEmerald: {
    backgroundColor: '#E8F8F0',
    borderColor: '#00C853',
    color: '#065F46',
  },
  quickBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 2,
  },
  segmentedSlot: {
    flexDirection: 'row',
    backgroundColor: '#122557',
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: '#2A4E9E',
    gap: 4,
  },
  segmentPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  segmentPillActive: {
    backgroundColor: '#FFB800',
  },
  segmentText: {
    color: '#A5BBE6',
    fontSize: 11,
    fontWeight: '800',
  },
  segmentTextActive: {
    color: '#1E293B',
    fontWeight: '900',
  },
  bottomRow: {
    flexDirection: 'row',
    gap: 12,
  },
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
    backgroundColor: '#162C6E',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#3B82F6',
    padding: 20,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
  },
  modalTitle: {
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
