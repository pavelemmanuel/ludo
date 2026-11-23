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
  return <RuleSwitch label={t.thirdSixPenaltyLabel} description={t.thirdSixPenaltyDescription} enabled={enabled} onChange={onChange} />;
}

export function RuleSwitch({ label, description, enabled, onChange }: {
  label: string;
  description?: string;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text style={styles.label}>{label}</Text>
        {description && <Text style={styles.description}>{description}</Text>}
      </View>
      <Switch
        accessibilityLabel={label}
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
