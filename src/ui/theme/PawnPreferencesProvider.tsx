import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_PAWN_SPEED,
  loadAppearance,
  loadPawnSpeed,
  PawnSpeed,
  saveAppearance,
  savePawnSpeed,
} from '../../storage/matchStorage';
import { Appearance, appearanceForBoard, BoardStyle, ControlStyle, PawnStyle } from './appearance';

const defaultAppearance = appearanceForBoard('classic');

const PawnPreferencesContext = createContext<{
  appearance: Appearance;
  selectBoard: (board: BoardStyle) => void;
  selectControls: (controls: ControlStyle) => void;
  selectStyle: (style: PawnStyle) => void;
  speed: PawnSpeed;
  selectSpeed: (speed: PawnSpeed) => void;
}>({
  appearance: defaultAppearance,
  selectBoard: () => {},
  selectControls: () => {},
  selectStyle: () => {},
  speed: DEFAULT_PAWN_SPEED,
  selectSpeed: () => {},
});

export function PawnPreferencesProvider({ children }: React.PropsWithChildren) {
  const current = useRef<Appearance | null>(null);
  const [appearance, setAppearance] = useState(defaultAppearance);
  const [selectedSpeed, setSelectedSpeed] = useState<PawnSpeed | null>(null);

  useEffect(() => {
    let mounted = true;
    loadAppearance().then((saved) => {
      if (!mounted || current.current) return;
      current.current = saved;
      setAppearance(saved);
    });
    loadPawnSpeed().then((saved) => {
      if (mounted) setSelectedSpeed((speed) => speed ?? saved);
    });
    return () => { mounted = false; };
  }, []);

  const updateAppearance = useCallback((next: Appearance) => {
    current.current = next;
    setAppearance(next);
    saveAppearance(next);
  }, []);
  const selectBoard = useCallback((board: BoardStyle) => {
    updateAppearance(appearanceForBoard(board));
  }, [updateAppearance]);
  const selectControls = useCallback((controls: ControlStyle) => {
    updateAppearance({ ...(current.current ?? defaultAppearance), controls });
  }, [updateAppearance]);
  const selectStyle = useCallback((pawn: PawnStyle) => {
    updateAppearance({ ...(current.current ?? defaultAppearance), pawn });
  }, [updateAppearance]);
  const selectSpeed = useCallback((speed: PawnSpeed) => {
    setSelectedSpeed(speed);
    void savePawnSpeed(speed);
  }, []);

  const preference = useMemo(() => ({
    appearance, selectBoard, selectControls, selectStyle,
    speed: selectedSpeed ?? DEFAULT_PAWN_SPEED,
    selectSpeed,
  }), [appearance, selectBoard, selectControls, selectStyle, selectedSpeed, selectSpeed]);

  return <PawnPreferencesContext.Provider value={preference}>{children}</PawnPreferencesContext.Provider>;
}

export function usePawnPreferences() {
  return useContext(PawnPreferencesContext);
}
