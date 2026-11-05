/*
 * Customize contract for playground demos.
 *
 * A demo folder may export a spec from src/demos/<name>/customize.ts:
 *
 *   import type { CustomizeSpec } from '../../lib/customize';
 *   const spec: CustomizeSpec = { props: [...] };
 *   export default spec;
 *
 * The component page then renders a "Personalizar" panel (live controls built
 * with the kit's own components) and a "Props" table. Every prop is listed in
 * the table; props with a `control` also get a live control.
 *
 * How a live value reaches the demo:
 * - `css`: the panel sets that custom property (value + unit) on every
 *   [data-customize-target] element of the page, in Vanilla and React.
 * - `attr`: the panel sets that attribute on the Vanilla
 *   [data-customize-target] element (an <mk-*> element recreates its engine);
 *   booleans add/remove it. React demos read the same values with
 *   useCustomize() from lib/use-customize.ts and pass them as props.
 * - neither: the value is only delivered through useCustomize() and the
 *   `mk:customize` event (detail: { values }), for demos that wire it by hand.
 */

export type ControlSpec =
  | { kind: 'color' }
  | { kind: 'range'; min: number; max: number; step?: number; unit?: string }
  | { kind: 'toggle' }
  | { kind: 'select'; options: ReadonlyArray<string> }
  | { kind: 'text' };

export type PropValue = string | number | boolean;

export interface PropSpec {
  /** Prop name as the React component takes it (camelCase). */
  name: string;
  /** TypeScript type shown in the table, e.g. `number`, `"idle" | "error"`, `(value: string) => void`. */
  type: string;
  /** Default value. `null` shows "-" (callbacks, required data). */
  default: PropValue | null;
  /** One sentence, in Spanish. */
  description: string;
  /** A live control in the panel. Omit for table-only props (callbacks, data arrays). */
  control?: ControlSpec;
  /** CSS custom property the value drives, e.g. `--mk-branch-nav-accent`. */
  css?: string;
  /** Attribute of the Vanilla element the value drives, e.g. `row-height`. */
  attr?: string;
}

export interface CustomizeSpec {
  props: PropSpec[];
}

export type CustomizeValues = Record<string, PropValue>;

/** Value with its unit, as written into a custom property or an attribute. */
export function formatValue(prop: PropSpec, value: PropValue): string {
  if (typeof value === 'number' && prop.control?.kind === 'range' && prop.control.unit && prop.css) {
    return `${value}${prop.control.unit}`;
  }
  return String(value);
}

/** The values a spec starts with: every prop that has a control and a non-null default. */
export function defaultsOf(spec: CustomizeSpec): CustomizeValues {
  const values: CustomizeValues = {};
  for (const prop of spec.props) if (prop.control && prop.default !== null) values[prop.name] = prop.default;
  return values;
}
