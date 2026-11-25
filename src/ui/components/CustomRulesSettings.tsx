import React from 'react';
import { View } from 'react-native';
import { DEFAULT_CUSTOM_RULES } from '../../engine/rulesets';
import type { CustomRules } from '../../engine/types';
import type { Translations } from '../../i18n/translations';
import { RuleSwitch } from './ThirdSixSetting';

export function CustomRulesSettings({ t, value, onChange }: {
  t: Translations;
  value?: Partial<CustomRules>;
  onChange: (changes: Partial<CustomRules>) => void;
}) {
  const rules = { ...DEFAULT_CUSTOM_RULES, ...value };
  const labels = t.customRuleLabels;
  const captures = rules.captureAction !== 'NONE';

  return (
    <View>
      <RuleSwitch label={labels.exitOnSix} enabled={rules.exitRoll !== null} onChange={(enabled) => onChange({ exitRoll: enabled ? 6 : null })} />
      <RuleSwitch label={labels.safeSquares} enabled={rules.safeSquaresEnabled} onChange={(safeSquaresEnabled) => onChange({ safeSquaresEnabled })} />
      <RuleSwitch
        label={labels.blockades}
        description={rules.blockadesEnabled ? t.blockadeStartSquareRule : undefined}
        enabled={rules.blockadesEnabled}
        onChange={(blockadesEnabled) => onChange({ blockadesEnabled })}
      />
      {rules.blockadesEnabled && (
        <RuleSwitch
          label={labels.blockadesBlockAlliedPassage}
          enabled={rules.blockadesBlockAlliedPassage}
          onChange={(blockadesBlockAlliedPassage) => onChange({ blockadesBlockAlliedPassage })}
        />
      )}
      <RuleSwitch label={labels.captures} enabled={captures} onChange={(enabled) => onChange({ captureAction: enabled ? 'RETURN_TO_BASE' : 'NONE' })} />
      {captures && (
        <RuleSwitch
          label={labels.prisons}
          enabled={rules.captureAction === 'IMPRISON_IN_CAMP'}
          onChange={(enabled) => onChange({ captureAction: enabled ? 'IMPRISON_IN_CAMP' : 'RETURN_TO_BASE' })}
        />
      )}
      <RuleSwitch label={labels.extraRollOnSix} enabled={rules.extraRollOnSix} onChange={(extraRollOnSix) => onChange({ extraRollOnSix })} />
      {captures && (
        <RuleSwitch label={labels.extraRollOnCapture} enabled={rules.extraRollOnCapture} onChange={(extraRollOnCapture) => onChange({ extraRollOnCapture })} />
      )}
      <RuleSwitch label={labels.extraRollOnFinish} enabled={rules.extraRollOnFinish} onChange={(extraRollOnFinish) => onChange({ extraRollOnFinish })} />
      <RuleSwitch
        label={labels.directFinishFromLane}
        description={t.directFinishFromLaneDescription}
        enabled={rules.directFinishFromLane}
        onChange={(directFinishFromLane) => onChange({ directFinishFromLane })}
      />
      {!rules.directFinishFromLane && (
        <RuleSwitch label={labels.exactFinish} enabled={rules.exactFinishRequired} onChange={(exactFinishRequired) => onChange({ exactFinishRequired })} />
      )}
    </View>
  );
}
