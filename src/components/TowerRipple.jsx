import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { createTowerRipple } from '../lib/towerRipple.js';

// Optional React Three Fiber adapter; the tower engine uses the same helper directly.
export default function TowerRipple({ floors, paused = false, color = '#e7be6e', edgeColor = '#f6d68c',
  fill = .24, edge = .75, duration = .9, stagger = .045, pause = 1.4, margin = .15, startDelay = 1 }) {
  const scene = useThree(state => state.scene), clock = useThree(state => state.clock);
  const effect = useRef(null), started = useRef(0);
  useEffect(() => {
    if (!floors?.length) return;
    const ripple = createTowerRipple({ scene, floors, color, edgeColor, fill, edge, duration, stagger, pause, margin, startDelay });
    effect.current = ripple; started.current = clock.getElapsedTime();
    return () => { ripple.dispose(); if (effect.current === ripple) effect.current = null; };
  }, [scene, clock, floors, color, edgeColor, fill, edge, duration, stagger, pause, margin, startDelay]);
  useEffect(() => {
    if (paused) effect.current?.pause();
    else { started.current = clock.getElapsedTime(); effect.current?.resume(); }
  }, [paused, clock, floors, color, edgeColor, fill, edge, duration, stagger, pause, margin, startDelay]);
  useFrame(() => effect.current?.update(clock.getElapsedTime() - started.current));
  return null;
}
