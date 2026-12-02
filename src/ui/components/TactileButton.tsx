import React, { useState } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { feedback } from '../feedback/feedback';
import { THEME } from '../theme/tokens';

export type TactileButtonVariant = 'brass' | 'cream' | 'walnut' | 'crimson';

interface TactileButtonProps {
  label: string;
  onPress: () => void;
  variant?: TactileButtonVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  compact?: boolean;
  icon?: React.ReactNode;
}

const VARIANT_COLORS: Record<
  TactileButtonVariant,
  {
    face: string;
    highlight: string;
    lip: string;
    text: string;
  }
> = {
  brass: {
    face: THEME.brass,
    highlight: THEME.brassHighlight,
    lip: THEME.brassLip,
    text: THEME.textOnCream,
  },
  cream: {
    face: THEME.cardSurface,
    highlight: '#FFFDF9',
    lip: THEME.dieLip,
    text: THEME.textOnCream,
  },
  walnut: {
    face: THEME.walnut,
    highlight: THEME.walnutHighlight,
    lip: THEME.walnutLip,
    text: THEME.textOnDark,
  },
  crimson: {
    face: THEME.danger,
    highlight: '#FF7A7C',
    lip: THEME.dangerLip,
    text: '#FFFFFF',
  },
};

export const TactileButton: React.FC<TactileButtonProps> = ({
  label,
  onPress,
  variant = 'brass',
  disabled = false,
  style,
  textStyle,
  compact = false,
  icon,
}) => {
  const [isPressed, setIsPressed] = useState(false);
  const colors = VARIANT_COLORS[variant];
  const lipHeight = compact ? 3 : 4;
  const sinkOffset = isPressed && !disabled ? 2.5 : 0;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPressIn={() => {
        if (!disabled) {
          setIsPressed(true);
          feedback.triggerHaptic('light');
        }
      }}
      onPressOut={() => setIsPressed(false)}
      onPress={() => {
        if (!disabled) {
          feedback.playSfx('ui_wood_tap', { pitchJitter: true });
          onPress();
        }
      }}
      style={[
        styles.outer,
        {
          opacity: disabled ? 0.48 : 1,
          paddingBottom: Math.max(1, lipHeight - sinkOffset),
          paddingTop: sinkOffset,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.lipLayer,
          {
            backgroundColor: colors.lip,
            top: sinkOffset + 2,
          },
        ]}
      />
      <View
        style={[
          styles.face,
          compact && styles.faceCompact,
          {
            backgroundColor: colors.face,
            borderTopColor: colors.highlight,
            borderColor: colors.lip,
          },
        ]}
      >
        {icon}
        <Text
          style={[
            styles.label,
            compact && styles.labelCompact,
            { color: colors.text },
            textStyle,
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
  },
  lipLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
  },
  face: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderTopWidth: 1.5,
  },
  faceCompact: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  labelCompact: {
    fontSize: 12,
  },
});
