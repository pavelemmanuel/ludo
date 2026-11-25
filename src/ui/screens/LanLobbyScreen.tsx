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
import { getPlayerColors, RULESET_IDS } from '../../engine/rulesets';
import { CustomRules, LANLobby, Match, RulesetId, WinMode } from '../../engine/types';
import { getRulesetLabel, Translations } from '../../i18n/translations';
import { DEFAULT_LAN_PORT, sharedDiscovery } from '../../lan/discovery';
import { HostServer } from '../../lan/hostServer';
import { PeerClient } from '../../lan/peerClient';
import { CustomRulesSettings } from '../components/CustomRulesSettings';
import { LudoHeader } from '../components/LudoHeader';
import { TabletopBackdrop } from '../components/TabletopBackdrop';
import { TactileButton } from '../components/TactileButton';
import { RuleSwitch, ThirdSixSetting } from '../components/ThirdSixSetting';
import { feedback } from '../feedback/feedback';
import { PLAYER_PALETTES, THEME } from '../theme/tokens';

interface LanLobbyScreenProps {
  t: Translations;
  onBack: () => void;
  onLanMatchStarted: (params: {
    match: Match;
    localPlayerId: string;
    hostServer?: HostServer;
    peerClient?: PeerClient;
  }) => void;
}

export const LanLobbyScreen: React.FC<LanLobbyScreenProps> = ({
  t,
  onBack,
  onLanMatchStarted,
}) => {
  const [tab, setTab] = useState<'HOST' | 'JOIN'>('HOST');
  const [playerName, setPlayerName] = useState('Joueur LAN');
  const [rulesetId, setRulesetId] = useState<RulesetId>('AFRICAN');
  const [diagonalPairs, setDiagonalPairs] = useState(false);
  const [customRules, setCustomRules] = useState<Partial<CustomRules>>({});
  const [winMode, setWinMode] = useState<WinMode>('CLASSIC');
  const [thirdSixPenaltyEnabled, setThirdSixPenaltyEnabled] = useState(false);
  const [turnTimeoutSeconds, setTurnTimeoutSeconds] = useState<number>(30);

  const [hostServer, setHostServer] = useState<HostServer | null>(null);
  const [activeLobby, setActiveLobby] = useState<LANLobby | null>(null);
  const lobbyLimit = activeLobby?.seatMode === 'DIAGONAL_PAIRS' ? 2 : 4;

  const [discoveredLobbies, setDiscoveredLobbies] = useState<LANLobby[]>([]);
  const [joinRoomCode, setJoinRoomCode] = useState('');
  const [joinHostAddress, setJoinHostAddress] = useState(
    `127.0.0.1:${DEFAULT_LAN_PORT}`
  );
  const [peerClient, setPeerClient] = useState<PeerClient | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    feedback.playSfx('ui_sheet_open');
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const unsub = sharedDiscovery.startBrowsing((lobbies) => {
      setDiscoveredLobbies(lobbies);
    });
    return () => {
      unsub();
    };
  }, [slideAnim]);

  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [28, 0],
  });

  const handleCreateLobby = () => {
    if (hostServer) {
      hostServer.close();
    }
    const server = new HostServer({
      hostName: playerName,
      rulesetId,
      seatMode: diagonalPairs ? 'DIAGONAL_PAIRS' : undefined,
      winMode: rulesetId === 'CUSTOM' ? winMode : 'CLASSIC',
      turnTimeoutSeconds,
      thirdSixPenaltyEnabled,
      customRules: rulesetId === 'CUSTOM' ? customRules : undefined,
    });
    setHostServer(server);
    setActiveLobby({ ...server.getLobby() });

    server.onMessage((msg) => {
      if (msg.type === 'LOBBY_STATE') {
        setActiveLobby({ ...msg.lobby });
      } else if (msg.type === 'MATCH_STATE') {
        onLanMatchStarted({
          match: msg.match,
          localPlayerId: 'player_host',
          hostServer: server,
        });
      }
    });
  };

  const handleJoinLobby = (code: string, address: string) => {
    setErrorMsg(null);
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return;

    if (peerClient) {
      peerClient.disconnect();
    }
    const client = new PeerClient({
      roomCode: cleanCode,
      hostAddress: address.trim(),
    });
    setPeerClient(client);

    client.onMessage((msg) => {
      if (msg.type === 'LOBBY_STATE') {
        setActiveLobby({ ...msg.lobby });
      } else if (msg.type === 'MATCH_STATE') {
        onLanMatchStarted({
          match: msg.match,
          localPlayerId: client.clientId,
          peerClient: client,
        });
      } else if (msg.type === 'ACTION_REJECTED') {
        setErrorMsg(msg.reason);
      }
    });

    setTimeout(() => {
      client.joinLobby(playerName);
    }, 120);
  };

  return (
    <TabletopBackdrop>
      <LudoHeader
        playerName="Player 340"
        coins={1250}
        showBack={true}
        showSettings={false}
        onBack={() => {
          if (hostServer) hostServer.close();
          if (peerClient) peerClient.disconnect();
          feedback.playSfx('ui_sheet_close');
          onBack();
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View
          style={{ gap: 14, opacity: slideAnim, transform: [{ translateX }] }}
        >

          {/* Segmented Pill Tabs */}
          <View style={styles.tabSlot}>
            {(['HOST', 'JOIN'] as const).map((mode) => {
              const active = tab === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => {
                    feedback.triggerHaptic('light');
                    feedback.playSfx('ui_card_toggle');
                    setTab(mode);
                  }}
                  style={[styles.tabPill, active && styles.tabPillActive]}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      active && styles.tabPillTextActive,
                    ]}
                  >
                    {mode === 'HOST' ? t.lanHostTab : t.lanJoinTab}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Player Name Cardstock */}
          <View style={styles.cardstockSheet}>
            <Text style={styles.label}>Nom du joueur / Player Name</Text>
            <TextInput
              value={playerName}
              onChangeText={setPlayerName}
              style={styles.input}
              placeholderTextColor={THEME.textMuted}
            />
          </View>

          {tab === 'HOST' ? (
            <View style={styles.cardstockSheet}>
              {!hostServer ? (
                <>
                  <Text style={styles.label}>{t.rulesetLabel}</Text>
                  <View style={styles.rowBtns}>
                    {RULESET_IDS.map((rId) => {
                      const active = rulesetId === rId;
                      return (
                        <Pressable
                          key={rId}
                          accessibilityRole="radio"
                          accessibilityLabel={getRulesetLabel(t, rId)}
                          accessibilityState={{ checked: active }}
                          onPress={() => {
                            feedback.triggerHaptic('light');
                            feedback.playSfx('ui_card_toggle');
                            setRulesetId(rId);
                          }}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}
                          >
                            {getRulesetLabel(t, rId)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {rulesetId === 'CUSTOM' && (
                    <>
                      <CustomRulesSettings t={t} value={customRules} onChange={(changes) => setCustomRules((rules) => ({ ...rules, ...changes }))} />
                      <Text style={styles.label}>{t.winModeLabel}</Text>
                      <View style={styles.rowBtns}>
                        {(['CLASSIC', 'FULL_RANKING'] as const).map((mode) => (
                          <Pressable
                            key={mode}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: mode === winMode }}
                            style={[styles.chip, mode === winMode && styles.chipActive]}
                            onPress={() => setWinMode(mode)}
                          >
                            <Text style={[styles.chipText, mode === winMode && styles.chipTextActive]}>
                              {mode === 'CLASSIC' ? t.classicWin : t.fullRankingWin}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </>
                  )}

                  <Text style={[styles.label, { marginTop: 6 }]}>
                    {t.turnTimerLabel}
                  </Text>
                  <View style={styles.rowBtns}>
                    {[15, 30, 45, 0].map((sec) => {
                      const active = turnTimeoutSeconds === sec;
                      return (
                        <Pressable
                          key={sec}
                          onPress={() => {
                            feedback.triggerHaptic('light');
                            feedback.playSfx('ui_card_toggle');
                            setTurnTimeoutSeconds(sec);
                          }}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}
                          >
                            {sec === 0 ? t.timerOff : `${sec}s`}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <ThirdSixSetting t={t} enabled={thirdSixPenaltyEnabled} onChange={setThirdSixPenaltyEnabled} />
                  <RuleSwitch label={t.diagonalPairsLabel} description={t.diagonalPairsDescription} enabled={diagonalPairs} onChange={setDiagonalPairs} />

                  <TactileButton
                    label={t.createLobby}
                    variant="brass"
                    onPress={handleCreateLobby}
                    style={{ marginTop: 6 }}
                  />
                </>
              ) : (
                activeLobby && (
                  <View style={{ gap: 12 }}>
                    <View style={styles.codeBanner}>
                      <View>
                        <Text style={styles.codeLabel}>{t.roomCodeLabel}</Text>
                        <Text style={styles.codeValue}>
                          {activeLobby.roomCode}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.codeLabel}>{t.hostIpLabel}</Text>
                        <Text style={styles.ipValue}>
                          {activeLobby.hostAddress}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.label}>{getRulesetLabel(t, activeLobby.rulesetId)}</Text>
                    {activeLobby.seatMode === 'DIAGONAL_PAIRS' && <Text style={styles.label}>{t.diagonalPairsLabel}</Text>}
                    {activeLobby.rulesetId === 'CUSTOM' && (
                      <CustomRulesSettings
                        t={t}
                        value={activeLobby.customRules}
                        onChange={(changes) => {
                          setCustomRules((rules) => ({ ...rules, ...changes }));
                          hostServer.updateLobbySettings({ customRules: changes });
                        }}
                      />
                    )}

                    <ThirdSixSetting
                      t={t}
                      enabled={activeLobby.thirdSixPenaltyEnabled}
                      onChange={(enabled) => {
                        setThirdSixPenaltyEnabled(enabled);
                        hostServer.updateLobbySettings({ thirdSixPenaltyEnabled: enabled });
                      }}
                    />

                    <Text style={styles.label}>
                      {t.connectedPlayers} ({activeLobby.players.length}/{lobbyLimit})
                    </Text>
                    {activeLobby.players.map((pl) => {
                      return (
                        <View key={pl.id} style={styles.lobbyPlayerRow}>
                          {getPlayerColors(pl.color, activeLobby.seatMode).map((color) => {
                            const palette = PLAYER_PALETTES[color];
                            return (
                              <View key={color} accessibilityLabel={t.colorNames[color]} style={[styles.colorBadge, { backgroundColor: palette.primary }]}>
                                <Text style={styles.colorBadgeText}>{palette.symbol}</Text>
                              </View>
                            );
                          })}
                          <Text style={styles.lobbyPlayerName}>
                            {pl.name} {pl.isHost ? '(Host)' : ''}
                          </Text>
                        </View>
                      );
                    })}

                    {activeLobby.players.length < lobbyLimit && (
                      <TactileButton
                        label="+ Simuler / Ajouter un joueur LAN invité"
                        variant="cream"
                        compact
                        onPress={() => {
                          hostServer.handleClientMessage({
                            type: 'JOIN_LOBBY',
                            roomCode: activeLobby.roomCode,
                            clientId: `peer_local_${activeLobby.players.length + 1}`,
                            playerName: `Appareil ${activeLobby.players.length + 1}`,
                          });
                        }}
                      />
                    )}

                    <TactileButton
                      label={
                        activeLobby.players.length < 2
                          ? t.waitingForPlayers
                          : t.startMatch
                      }
                      variant="brass"
                      disabled={activeLobby.players.length < 2}
                      onPress={() => hostServer.startMatch()}
                    />
                  </View>
                )
              )}
            </View>
          ) : (
            <View style={styles.cardstockSheet}>
              <Text style={styles.label}>{t.discoveredLobbies}</Text>
              {discoveredLobbies.length === 0 ? (
                <Text style={styles.mutedText}>{t.noLobbiesFound}</Text>
              ) : (
                discoveredLobbies.map((lob) => (
                  <Pressable
                    key={lob.roomCode}
                    onPress={() =>
                      handleJoinLobby(lob.roomCode, lob.hostAddress)
                    }
                    style={styles.discoveredCard}
                  >
                    <View>
                      <Text style={styles.discoveredTitle}>
                        Salon [{lob.roomCode}] • {lob.hostName}
                      </Text>
                      <Text style={styles.discoveredSub}>
                        {getRulesetLabel(t, lob.rulesetId)} • {lob.seatMode === 'DIAGONAL_PAIRS' ? `${t.diagonalPairsLabel} • ` : ''}
                        {lob.players.length}/{lob.seatMode === 'DIAGONAL_PAIRS' ? 2 : 4} •{' '}
                        {lob.hostAddress}
                      </Text>
                    </View>
                    <Text style={styles.joinActionText}>{t.connectBtn} →</Text>
                  </Pressable>
                ))
              )}

              <Text style={[styles.label, { marginTop: 8 }]}>
                {t.roomCodeLabel}
              </Text>
              <TextInput
                value={joinRoomCode}
                onChangeText={setJoinRoomCode}
                placeholder="Ex: LUDO"
                placeholderTextColor={THEME.textMuted}
                autoCapitalize="characters"
                style={styles.input}
              />

              <Text style={styles.label}>{t.joinByIpOrCode}</Text>
              <TextInput
                value={joinHostAddress}
                onChangeText={setJoinHostAddress}
                placeholder="192.168.1.42:4568"
                placeholderTextColor={THEME.textMuted}
                style={styles.input}
              />

              {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

              <TactileButton
                label={t.connectBtn}
                variant="brass"
                onPress={() => handleJoinLobby(joinRoomCode, joinHostAddress)}
                style={{ marginTop: 6 }}
              />

              {activeLobby && (
                <View style={{ marginTop: 10, gap: 4 }}>
                  <Text style={styles.label}>
                    ✓ Connecté au salon [{activeLobby.roomCode}] (
                    {activeLobby.players.length}/4)
                  </Text>
                  <Text style={styles.mutedText}>{t.waitingForPlayers}</Text>
                </View>
              )}
            </View>
          )}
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
  tabSlot: {
    flexDirection: 'row',
    backgroundColor: THEME.walnutRecess,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: THEME.walnutGroove,
    gap: 4,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: THEME.cardSurface,
  },
  tabPillText: {
    color: THEME.textMutedOnDark,
    fontSize: 13,
    fontWeight: '800',
  },
  tabPillTextActive: {
    color: THEME.textOnCream,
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
  label: {
    color: THEME.textOnCream,
    fontSize: 13,
    fontWeight: '800',
  },
  input: {
    backgroundColor: THEME.dieIvory,
    borderColor: THEME.cardBorder,
    borderWidth: 1.5,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: THEME.textOnCream,
    fontSize: 14,
    fontWeight: '700',
  },
  rowBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: THEME.cardBorder,
    backgroundColor: THEME.boardIvory,
  },
  chipActive: {
    borderColor: THEME.brassLip,
    backgroundColor: THEME.brass,
  },
  chipText: {
    color: THEME.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: THEME.textOnCream,
    fontWeight: '900',
  },
  codeBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: THEME.walnut,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: THEME.brass,
  },
  codeLabel: {
    color: THEME.textMutedOnDark,
    fontSize: 11,
    fontWeight: '700',
  },
  codeValue: {
    color: THEME.brassHighlight,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 2,
  },
  ipValue: {
    color: THEME.textOnDark,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
  },
  lobbyPlayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: THEME.boardIvory,
    borderWidth: 1,
    borderColor: THEME.cardBorder,
    padding: 10,
    borderRadius: 9,
  },
  colorBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  lobbyPlayerName: {
    color: THEME.textOnCream,
    fontSize: 14,
    fontWeight: '700',
  },
  mutedText: {
    color: THEME.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
  },
  discoveredCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: PLAYER_PALETTES.GREEN.softTint,
    borderColor: PLAYER_PALETTES.GREEN.primary,
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 12,
  },
  discoveredTitle: {
    color: THEME.textOnCream,
    fontSize: 14,
    fontWeight: '800',
  },
  discoveredSub: {
    color: THEME.textMuted,
    fontSize: 12,
  },
  joinActionText: {
    color: PLAYER_PALETTES.GREEN.dark,
    fontSize: 13,
    fontWeight: '900',
  },
  errorText: {
    color: PLAYER_PALETTES.RED.primary,
    fontSize: 12,
    fontWeight: '700',
  },
});
