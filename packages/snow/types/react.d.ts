import type { CSSProperties, ElementType, ForwardRefExoticComponent, ReactNode, RefAttributes, RefObject } from 'react';
import type { Snow, SnowEvents, SnowOptions } from './index.js';

/**
 * Snow on an element of your own.
 *
 * ```jsx
 * const { ref, snow } = useSnow({ amount: 0.6 });
 * return <form ref={ref}>…</form>;
 * ```
 *
 * `snow` is `null` until the element is on the page.
 */
export function useSnow<Element extends HTMLElement = HTMLDivElement>(options?: SnowOptions): { ref: RefObject<Element | null>; snow: Snow | null };

export interface SnowfallProps extends SnowOptions {
  children?: ReactNode;
  /** The element that is put around the children. Default `div`. */
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  onSnowman?: (detail: SnowEvents['snowman']) => void;
  onCollapse?: (detail: SnowEvents['collapse']) => void;
  onThrow?: (detail: SnowEvents['throw']) => void;
  onHit?: (detail: SnowEvents['hit']) => void;
  onBurst?: (detail: SnowEvents['burst']) => void;
  onTap?: (detail: SnowEvents['tap']) => void;
}

/**
 * Snow on whatever is inside. A ref gives you the running snow.
 *
 * ```jsx
 * <Snowfall amount={0.6} onSnowman={cheer}><Composer /></Snowfall>
 * ```
 */
export const Snowfall: ForwardRefExoticComponent<SnowfallProps & RefAttributes<Snow | null>>;
