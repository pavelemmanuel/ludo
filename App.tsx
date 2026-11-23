import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { createMatch } from './src/engine/moves';
import { CreateMatchParams, Match } from './src/engine/types';
import { Language, TRANSLATIONS } from './src/i18n/translations';
import { HostServer } from './src/lan/hostServer';
import { PeerClient } from './src/lan/peerClient';
import {
  loadPreferredLanguage,
  loadSavedSingleDeviceMatch,
  savePreferredLanguage,
  saveSingleDeviceMatch,
} from './src/storage/matchStorage';
import { feedback } from './src/ui/feedback/feedback';
import { DesignSandboxScreen } from './src/ui/screens/DesignSandboxScreen';
import { GameScreen } from './src/ui/screens/GameScreen';
import { HomeScreen } from './src/ui/screens/HomeScreen';
import { LanLobbyScreen } from './src/ui/screens/LanLobbyScreen';
import { MatchSetupScreen } from './src/ui/screens/MatchSetupScreen';
import { RulesScreen } from './src/ui/screens/RulesScreen';
import { PawnPreferencesProvider } from './src/ui/theme/PawnPreferencesProvider';
import { THEME } from './src/ui/theme/tokens';

type ScreenRoute =
  | 'HOME'
  | 'SETUP_SINGLE'
  | 'LAN_LOBBY'
  | 'GAME'
  | 'RULES'
  | 'SANDBOX';

export default function App() {
  return (
    <PawnPreferencesProvider>
      <LudoApp />
    </PawnPreferencesProvider>
  );
}

function LudoApp() {
  const [route, setRoute] = useState<ScreenRoute>('HOME');
  const [vsComputer, setVsComputer] = useState(false);
  const [language, setLanguage] = useState<Language>('fr');
  const [savedMatch, setSavedMatch] = useState<Match | null>(null);
  const [activeMatch, setActiveMatch] = useState<Match | null>(null);
  const [lanContext, setLanContext] = useState<{
    localPlayerId?: string;
    hostServer?: HostServer;
    peerClient?: PeerClient;
  }>({});
  const isPlaying = route === 'GAME' && activeMatch !== null;

  useEffect(() => {
    feedback.preloadCoreSfx();
    loadPreferredLanguage().then(setLanguage);
    loadSavedSingleDeviceMatch().then(setSavedMatch);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.LudoNative?.setMatchActive?.(isPlaying);
    }
  }, [isPlaying]);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    savePreferredLanguage(lang);
  };

  const handleStartSingleDeviceMatch = (params: CreateMatchParams) => {
    const m = createMatch(params);
    saveSingleDeviceMatch(m);
    setSavedMatch(m);
    setLanContext({});
    setActiveMatch(m);
    setRoute('GAME');
  };

  const t = TRANSLATIONS[language];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.container}>
        {route === 'HOME' && (
          <HomeScreen
            language={language}
            onChangeLanguage={handleLanguageChange}
            savedMatch={savedMatch}
            onResumeSavedMatch={() => {
              if (savedMatch) {
                setLanContext({});
                setActiveMatch(savedMatch);
                setRoute('GAME');
              }
            }}
            onSelectSingleDevice={(computer) => {
              setVsComputer(computer);
              setRoute('SETUP_SINGLE');
            }}
            onSelectLanMode={() => setRoute('LAN_LOBBY')}
            onSelectRulesGuide={() => setRoute('RULES')}
            onOpenSandbox={() => setRoute('SANDBOX')}
          />
        )}

        {route === 'SETUP_SINGLE' && (
          <MatchSetupScreen
            t={t}
            vsComputer={vsComputer}
            onBack={() => setRoute('HOME')}
            onStartMatch={handleStartSingleDeviceMatch}
          />
        )}

        {route === 'LAN_LOBBY' && (
          <LanLobbyScreen
            t={t}
            onBack={() => setRoute('HOME')}
            onLanMatchStarted={({
              match,
              localPlayerId,
              hostServer,
              peerClient,
            }) => {
              setLanContext({ localPlayerId, hostServer, peerClient });
              setActiveMatch(match);
              setRoute('GAME');
            }}
          />
        )}

        {route === 'RULES' && (
          <RulesScreen t={t} onBack={() => setRoute('HOME')} />
        )}

        {route === 'SANDBOX' && (
          <DesignSandboxScreen t={t} onBack={() => setRoute('HOME')} />
        )}

        {isPlaying && activeMatch && (
          <GameScreen
            initialMatch={activeMatch}
            localPlayerId={lanContext.localPlayerId}
            hostServer={lanContext.hostServer}
            peerClient={lanContext.peerClient}
            t={t}
            onExitToHome={() => {
              if (lanContext.hostServer) lanContext.hostServer.close();
              if (lanContext.peerClient) lanContext.peerClient.disconnect();
              setLanContext({});
              loadSavedSingleDeviceMatch().then(setSavedMatch);
              setRoute('HOME');
            }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.feltTop,
  },
  container: {
    flex: 1,
    backgroundColor: THEME.feltBottom,
  },
});
