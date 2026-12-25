'use client';

// React bindings. React itself is not bundled: this file uses the copy your app already has.

import { createElement, forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { snow } from './index.js';

/** Options that need a fresh start. The rest can change while it snows. */
const restartKey = ({ flakes, zIndex, calm }) => JSON.stringify([flakes, zIndex, calm]);

/**
 * Snow on an element of your own.
 *
 *   const { ref, snow } = useSnow({ amount: 0.6 });
 *   return <form ref={ref}>…</form>;
 *
 * @param {import('../types/index.js').SnowOptions} [options]
 */
export function useSnow(options = {}) {
  const ref = useRef(null);
  const latest = useRef(options);
  latest.current = options;
  const [running, setRunning] = useState(null);

  useEffect(() => {
    if (!ref.current) return undefined;
    const started = snow(ref.current, latest.current);
    setRunning(started);
    return () => {
      started.destroy();
      setRunning(null);
    };
  }, [restartKey(options)]);

  const { amount, wind, depth, ground, palette, outfit, play } = options;
  useEffect(() => {
    const changed = { amount, wind, depth, ground, palette, outfit, play };
    for (const key of Object.keys(changed)) if (changed[key] === undefined) delete changed[key];
    running?.set(changed);
  }, [running, amount, wind, depth, ground, palette, outfit, play]);

  return { ref, snow: running };
}

const EVENTS = { snowman: 'onSnowman', collapse: 'onCollapse', throw: 'onThrow', hit: 'onHit', burst: 'onBurst', tap: 'onTap' };

/**
 * Snow on whatever is inside. A ref gives you the running snow.
 *
 *   <Snowfall amount={0.6} onSnowman={cheer}><Composer /></Snowfall>
 */
export const Snowfall = forwardRef(function Snowfall({ children, as = 'div', className, style, onSnowman, onCollapse, onThrow, onHit, onBurst, onTap, ...options }, outer) {
  const { ref, snow: running } = useSnow(options);
  const handlers = useRef({});
  handlers.current = { onSnowman, onCollapse, onThrow, onHit, onBurst, onTap };
  useImperativeHandle(outer, () => running, [running]);
  useEffect(() => {
    if (!running) return undefined;
    const stops = Object.entries(EVENTS).map(([type, name]) => running.on(type, detail => handlers.current[name]?.(detail)));
    return () => stops.forEach(stop => stop());
  }, [running]);
  return createElement(as, { ref, className, style }, children);
});
