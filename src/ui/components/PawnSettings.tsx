import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import { Translations } from '../../i18n/translations';
import {
  BOARD_STYLES, BOARD_THEMES,
  CONTROL_STYLES, CONTROL_THEMES, ControlStyle, PAWN_STYLES,
} from '../theme/appearance';
import { usePawnPreferences } from '../theme/PawnPreferencesProvider';
import { THEME } from '../theme/tokens';
import { BoardPreview } from './BoardPreview';
import { PawnArtwork } from './PawnToken';

function ControlsPreview({ controls }: { controls: ControlStyle }) {
  const theme = CONTROL_THEMES[controls];
  const ribbonName = controls === 'crest' || controls === 'sugar';
  const footerName = controls === 'harbor' || controls === 'meadow';
  const separatedName = ribbonName || footerName;
  const dieColor = { classic: '#71A9E9', harbor: '#99DCD6', crest: '#F6D592', console: '#E5EFF8', meadow: '#E0FFA1', sugar: '#FFD0D7' }[controls];
  const controlY = ribbonName ? 14 : 5;
  const nameY = ribbonName ? 4 : footerName ? 25 : 12;
  const prison = theme.prison;
  return (
    <Svg accessible={false} width={76} height={50} viewBox="0 0 76 50">
      <Rect x={1} y={1} width={74} height={31} rx={theme.radius / 2} fill={theme.panel} stroke={theme.edge} strokeWidth={1.4} />
      {separatedName && <Rect x={3} y={nameY - 1} width={70} height={8} rx={2} fill={theme.identity} />}
      <Rect x={separatedName ? 22 : 24} y={nameY + 1.5} width={separatedName ? 32 : 21} height={3.5} rx={1.5} fill={theme.mutedInk} />
      <Rect x={7} y={controlY} width={12} height={13} rx={controls === 'crest' ? 6 : 3} fill={theme.identity} stroke={theme.edge} />
      <Circle cx={13} cy={controlY + 6} r={3} fill={dieColor} />
      <Rect x={55} y={controlY - 1} width={15} height={15} rx={theme.diceRadius / 2} fill={theme.socket} stroke={theme.edge} />
      <Rect x={57} y={controlY + 1} width={11} height={11} rx={2} fill={dieColor} />
      <Circle cx={60.5} cy={controlY + 4.4} r={1} fill={theme.socket} />
      <Circle cx={64.5} cy={controlY + 8.4} r={1} fill={theme.socket} />
      <Rect x={1} y={35} width={74} height={14} rx={prison.radius / 2} fill={prison.panel} stroke={prison.edge} />
      {[16, 28, 40, 52].map((x) => (
        <Rect key={x} x={x} y={38} width={8} height={8}
          rx={prison.shape === 'grid' ? 1 : prison.shape === 'arch' ? 2.5 : 4}
          fill={prison.cell} stroke={theme.mutedInk} strokeWidth={0.8} />
      ))}
    </Svg>
  );
}

function Choices<T extends string>({
  label, options, selected, labels, onSelect, renderPreview, columns = 2, hint,
}: {
  label: string;
  options: readonly T[];
  selected: T;
  labels: Record<T, string>;
  onSelect: (option: T) => void;
  renderPreview?: (option: T) => React.ReactNode;
  columns?: 2 | 3;
  hint?: string;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.label}>{label}</Text>
      {hint && <Text style={styles.hint}>{hint}</Text>}
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.options}>
        {options.map((option) => {
          const checked = option === selected;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityLabel={labels[option]}
              aria-checked={checked}
              onPress={() => onSelect(option)}
              style={({ pressed }) => [
                styles.option,
                columns === 3 && styles.third,
                checked && styles.selected,
                pressed && styles.pressed,
              ]}
            >
              {renderPreview?.(option)}
              <Text style={[styles.optionLabel, checked && styles.selectedLabel]}>{labels[option]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function PawnSettings({ t }: { t: Translations }) {
  const { appearance, selectBoard, selectControls, selectStyle, speed, selectSpeed } = usePawnPreferences();
  const defaults = BOARD_THEMES[appearance.board];
  const hasOverrides = appearance.controls !== defaults.controls || appearance.pawn !== defaults.pawn;

  return (
    <>
      <Choices
        label={t.boardStyleLabel}
        hint={t.boardDefaultsHint}
        options={BOARD_STYLES}
        selected={appearance.board}
        labels={{ classic: t.boardStyleClassic, coast: t.boardStyleCoast, court: t.boardStyleCourt, arcade: t.boardStyleArcade, garden: t.boardStyleGarden, candy: t.boardStyleCandy }}
        onSelect={(board) => { if (board !== appearance.board) selectBoard(board); }}
        renderPreview={(board) => <BoardPreview board={board} size={70} />}
      />
      <Choices
        label={t.controlStyleLabel}
        options={CONTROL_STYLES}
        selected={appearance.controls}
        labels={{ classic: t.controlStyleClassic, harbor: t.controlStyleHarbor, crest: t.controlStyleCrest, console: t.controlStyleConsole, meadow: t.controlStyleMeadow, sugar: t.controlStyleSugar }}
        onSelect={selectControls}
        renderPreview={(controls) => <ControlsPreview controls={controls} />}
      />
      <Choices
        label={t.pawnStyleLabel}
        options={PAWN_STYLES}
        selected={appearance.pawn}
        labels={{ sculpted: t.pawnStyleSculpted, original: t.pawnStyleOriginal, sailor: t.pawnStyleSailor, royal: t.pawnStyleRoyal, pin: t.pawnStylePin, sprout: t.pawnStyleSprout, jelly: t.pawnStyleJelly }}
        onSelect={selectStyle}
        renderPreview={(pawn) => <PawnArtwork style={pawn} color="RED" size={30} />}
        columns={3}
      />
      {hasOverrides && (
        <Pressable accessibilityRole="button" onPress={() => selectBoard(appearance.board)} style={styles.restore}>
          <Text style={styles.restoreLabel}>{t.restoreBoardDefaults}</Text>
        </Pressable>
      )}
      <Choices
        label={t.pawnSpeedLabel}
        options={['slow', 'normal', 'fast']}
        selected={speed}
        labels={{ slow: t.pawnSpeedSlow, normal: t.pawnSpeedNormal, fast: t.pawnSpeedFast }}
        onSelect={selectSpeed}
        columns={3}
      />
    </>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  label: {
    color: THEME.textMutedOnDark,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  hint: { color: THEME.textMutedOnDark, fontSize: 13, lineHeight: 18 },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    flexBasis: '47%',
    flexGrow: 1,
    maxWidth: '50%',
    minHeight: 44,
    borderRadius: 12,
    borderCurve: 'continuous',
    borderWidth: 2,
    borderColor: THEME.pillBorder,
    backgroundColor: THEME.feltWell,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  third: { flexBasis: '30%', maxWidth: '33.33%' },
  selected: { borderColor: THEME.brassHighlight, backgroundColor: '#254481' },
  pressed: { opacity: 0.8 },
  optionLabel: {
    color: THEME.textMutedOnDark,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  selectedLabel: { color: THEME.textOnDark },
  restore: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  restoreLabel: { color: THEME.brassHighlight, fontSize: 13, fontWeight: '800' },
});
