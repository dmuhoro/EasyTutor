import { cssInterop } from 'nativewind';
import type { ComponentType } from 'react';

/**
 * The component argument seen by `cssInterop`. `cssInterop` is generic over the
 * component's props, so a generic wrapper cannot satisfy its conditional
 * mapping type without a cast; the cast is confined to this one boundary.
 */
type InteropTarget = Parameters<typeof cssInterop>[0];
type InteropMapping = Parameters<typeof cssInterop>[1];

/**
 * Registers NativeWind v4 `className -> style` interop for third-party native
 * components (e.g. `expo-linear-gradient`, `expo-blur`) so `className`
 * layout utilities like `flex-1` do not collapse to 0 height on Android/iOS.
 *
 * The registration is global: NativeWind's JSX factory (`jsxImportSource:
 * "nativewind"`) looks the base component up in `interopComponents` at render
 * time, so the original import keeps working and the return value is unused.
 */
export function ensureStyleInterop<P extends object>(
  Component: ComponentType<P>,
): ComponentType<P> {
  cssInterop(Component as InteropTarget, {
    className: 'style',
  } as InteropMapping);
  return Component;
}
