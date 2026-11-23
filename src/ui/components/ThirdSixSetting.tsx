import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Translations } from '../../i18n/translations';
import { THEME } from '../theme/tokens';

interface ThirdSixSettingProps {
  t: Translations;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

export function ThirdSixSetting({ t, enabled, onChange }: ThirdSixSettingProps) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text style={styles.label}>{t.thirdSixPenaltyLabel}</Text>
        <Text style={styles.description}>{t.thirdSixPenaltyDescription}</Text>
      </View>
      <Switch
        aria-label={t.thirdSixPenaltyLabel}
        value={enabled}
        onValueChange={onChange}
        trackColor={{ false: THEME.textMuted, true: THEME.headerBlueDark }}
        hitSlop={8}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  copy: { flex: 1, gap: 2 },
  label: { color: THEME.textOnCream, fontSize: 14, fontWeight: '800' },
  description: { color: THEME.textMuted, fontSize: 13, lineHeight: 18 },
});
