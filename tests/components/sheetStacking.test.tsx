import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { describe, expect, it } from 'vitest';
import { Sheet } from '../../components/Sheet';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const flattenStyle = (style: unknown): Record<string, unknown> => {
  if (Array.isArray(style)) return Object.assign({}, ...style.map(flattenStyle));
  if (style && typeof style === 'object') return style as Record<string, unknown>;
  return {};
};

describe('Sheet stacking', () => {
  it('renders the panel above the backdrop so controls receive taps', async () => {
    let tree: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      tree = TestRenderer.create(
        React.createElement(Sheet, {
          isOpen: true,
          onClose: () => {},
          children: React.createElement('Text', null, 'sheet content'),
        }),
      );
    });
    if (!tree) throw new Error('Sheet did not render');

    const nodes = tree.root.findAll(() => true);
    const backdrop = nodes.find(
      (node) => String(node.type) === 'TouchableOpacity'
        && String(node.props.className ?? '').includes('bg-black/50'),
    );
    const panel = nodes.find((node) => String(node.type) === 'AnimatedView');

    expect(backdrop).toBeDefined();
    expect(panel).toBeDefined();

    // The backdrop is z-40. A panel without a higher z-index is painted
    // underneath it on web, and every tap on the sheet hits the backdrop.
    const backdropZ = Number(
      String(backdrop?.props.className ?? '').match(/z-(\d+)/)?.[1] ?? NaN,
    );
    const panelZ = Number(flattenStyle(panel?.props.style).zIndex ?? NaN);
    expect(Number.isFinite(backdropZ)).toBe(true);
    expect(panelZ).toBeGreaterThan(backdropZ);
  });
});
