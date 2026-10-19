'use client';

import { Component, type ReactNode, type RefObject } from 'react';
import { captureLayout, reflowLayout, type CapturedLayout } from '../motion/layout';

export interface FlipGroupProps {
  /** The list element. */
  root: RefObject<HTMLElement | null>;
  /** Items inside it; they need a stable `data-flip-id`. */
  selector?: string;
  /** Changes whenever the layout should animate (order, filter, grouping): e.g. the ids joined. */
  signature: string;
  children?: ReactNode;
}

/**
 * Plays Stepbro's layout reflow when `signature` changes: the layout is
 * measured just before React commits and the items travel from there. A class
 * component, because only `getSnapshotBeforeUpdate` reads the DOM before the commit.
 */
export class FlipGroup extends Component<FlipGroupProps> {
  private flip: ReturnType<typeof reflowLayout> = null;

  override getSnapshotBeforeUpdate(previous: Readonly<FlipGroupProps>): CapturedLayout | null {
    const node = this.props.root.current;
    if (previous.signature === this.props.signature || !node) return null;
    return captureLayout(node, this.props.selector ?? '[data-flip-id]');
  }

  override componentDidUpdate(_previous: unknown, _state: unknown, before: CapturedLayout | null) {
    const node = this.props.root.current;
    if (!before || !node) return;
    this.flip?.kill();
    this.flip = reflowLayout(node, this.props.selector ?? '[data-flip-id]', before);
  }

  override componentWillUnmount() {
    this.flip?.kill();
  }

  override render() {
    return this.props.children;
  }
}
