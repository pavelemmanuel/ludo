import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Translations } from '../../i18n/translations';
import { LudoHeader } from '../components/LudoHeader';
import { TabletopBackdrop } from '../components/TabletopBackdrop';
import { TactileButton } from '../components/TactileButton';
import { feedback } from '../feedback/feedback';
import { THEME } from '../theme/tokens';

interface RulesScreenProps {
  t: Translations;
  onBack: () => void;
}

export const RulesScreen: React.FC<RulesScreenProps> = ({ t, onBack }) => {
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
          style={{ gap: 14, opacity: slideAnim, transform: [{ translateX }] }}
        >

          <View style={styles.bookletCard}>
            <Text style={styles.cardTitle}>1. {t.standardRuleset}</Text>
            <View style={styles.divider} />
            <Text style={styles.bullet}>
              • 2 à 4 joueurs, 4 pions par joueur, 1 dé à 6 faces.
            </Text>
            <Text style={styles.bullet}>
              • Sortie de la base uniquement sur un 6 (consomme le 6, relance accordée).
            </Text>
            <Text style={styles.bullet}>
              • 8 cases protégées sur le parcours de 52 cases (4 cases de départ + 4 cases étoilées) où aucune capture n’est possible.
            </Text>
            <Text style={styles.bullet}>
              • Capture : atterrir sur un pion adverse isolé hors case protégée le renvoie dans sa Base et donne 1 relance.
            </Text>
            <Text style={styles.bullet}>
              • {t.thirdSixPenaltyLabel}. {t.thirdSixPenaltyDescription}
            </Text>
            <Text style={styles.bullet}>
              • Arrivée exacte obligatoire au centre (case 57) après le couloir privé de 5 cases.
            </Text>
          </View>

          <View style={[styles.bookletCard, { borderColor: THEME.brass }]}>
            <Text style={[styles.cardTitle, { color: THEME.brassLip }]}>
              2. {t.africanRuleset}
            </Text>
            <View style={[styles.divider, { backgroundColor: THEME.brass }]} />
            <Text style={styles.bullet}>
              • Aucune case du parcours principal ne protège des captures, y compris les cases de départ.
            </Text>
            <Text style={styles.bullet}>
              • Emprisonnement : un pion adverse isolé capturé est placé dans la prison du camp qui l’a capturé. La capture ne donne pas de relance.
            </Text>
            <Text style={styles.bullet}>
              • Libération : un 6 peut ramener un prisonnier dans la base de son propriétaire. Il faut un autre 6 pour le faire sortir de sa base.
            </Text>
            <Text style={styles.bullet}>
              • Barrières : 2 pions alliés ou plus sur la même case du parcours principal forment une barrière infranchissable et incapturable par les adversaires.
            </Text>
            <Text style={styles.bullet}>• {t.africanAlliedBlockadeRule}</Text>
            <Text style={styles.bullet}>• {t.blockadeStartSquareRule}</Text>
            <Text style={styles.bullet}>
              • Dissolution : dès qu’il reste moins de 2 pions alliés sur la case, la barrière disparaît.
            </Text>
            <Text style={styles.bullet}>• {t.directFinishFromLaneDescription}</Text>
            <Text style={styles.bullet}>• {t.africanFinishBonusRule}</Text>
            <Text style={styles.bullet}>• {t.africanTurnRule}</Text>
            <Text style={styles.bullet}>
              • Victoire : le premier joueur qui a ses 4 pions au centre à la fin de son tour gagne.
            </Text>
          </View>

          <View style={styles.bookletCard}>
            <Text style={styles.cardTitle}>3. {t.customRuleset}</Text>
            <View style={styles.divider} />
            <Text style={styles.bullet}>{t.customRulesetDesc}</Text>
          </View>
        </Animated.View>
      </ScrollView>
    </TabletopBackdrop>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 18,
    maxWidth: 760,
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
  bookletCard: {
    backgroundColor: THEME.cardSurface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: THEME.cardBorder,
    borderBottomWidth: 4,
    borderBottomColor: THEME.dieLip,
    padding: 18,
    gap: 8,
  },
  cardTitle: {
    color: THEME.textOnCream,
    fontSize: 16,
    fontWeight: '900',
  },
  divider: {
    height: 1.5,
    backgroundColor: THEME.cardBorder,
    marginBottom: 4,
  },
  bullet: {
    color: THEME.textOnCream,
    fontSize: 13,
    lineHeight: 19,
    opacity: 0.88,
  },
});
