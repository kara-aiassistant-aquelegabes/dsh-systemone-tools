/**
 * Resizable read-only log viewer for the injection activity panel.
 *
 * Adapted from the dsh-plugin-standards `assets/resizable-log.js` component:
 * the text area resizes vertically with a visible handle, and two native
 * Button actions change its height from the keyboard. Colors and borders use
 * only theme tokens so light and dark themes follow the shell.
 */
import * as React from 'react';
import { Button } from '@deepseek-ai/dsh-client-ui-primitives/client';

/** Props of the local resizable log viewer. */
export interface ResizableLogProps {
  text: string;
  label: string;
  growLabel: string;
  shrinkLabel: string;
  initialHeight?: number;
  minHeight?: number;
  maxHeight?: number;
}

/**
 * Render a read-only log area with vertical resize and height actions.
 *
 * @param props - log text, localized labels and height bounds.
 * @returns the resizable log element.
 */
export function ResizableLog({
  text,
  label,
  growLabel,
  shrinkLabel,
  initialHeight = 240,
  minHeight = 120,
  maxHeight = 600,
}: ResizableLogProps): React.ReactElement {
  const [height, setHeight] = React.useState(initialHeight);

  /** Clamp a proposed height into the configured range. */
  function clampHeight(next: number): number {
    return Math.min(maxHeight, Math.max(minHeight, next));
  }

  return React.createElement(
    'div',
    { style: styles.root, 'data-resizable-log': true },
    React.createElement(
      'div',
      { style: styles.header },
      React.createElement('span', { style: styles.label }, label),
      React.createElement(
        'span',
        { style: styles.actions },
        React.createElement(
          Button,
          {
            type: 'button',
            variant: 'ghost',
            'aria-label': shrinkLabel,
            title: shrinkLabel,
            disabled: height <= minHeight,
            onClick: () => setHeight((current) => clampHeight(current - 40)),
            style: styles.resizeButton,
          },
          '\u2212',
        ),
        React.createElement(
          Button,
          {
            type: 'button',
            variant: 'ghost',
            'aria-label': growLabel,
            title: growLabel,
            disabled: height >= maxHeight,
            onClick: () => setHeight((current) => clampHeight(current + 40)),
            style: styles.resizeButton,
          },
          '+',
        ),
      ),
    ),
    React.createElement('textarea', {
      readOnly: true,
      value: text ?? '',
      'aria-label': label,
      spellCheck: false,
      wrap: 'off',
      style: {
        width: '100%',
        height,
        minHeight,
        maxHeight,
        resize: 'vertical',
        overflow: 'auto',
        boxSizing: 'border-box',
        padding: 10,
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: 12.5,
        lineHeight: 1.5,
        whiteSpace: 'pre',
        color: 'var(--dsw-alias-label-primary)',
        background: 'var(--dsw-alias-bg-layer-1)',
        border: '1px solid var(--dsw-alias-border-l4)',
        borderRadius: 'var(--dsw-radius-md)',
      },
    }),
  );
}

const styles = {
  root: { display: 'flex', flexDirection: 'column', gap: 4 },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' },
  actions: { display: 'inline-flex', gap: 4 },
  resizeButton: {
    minWidth: 24,
    minHeight: 24,
    padding: 0,
    color: 'var(--dsw-alias-label-secondary)',
    background: 'transparent',
    border: '1px solid var(--dsw-alias-border-l4)',
    borderRadius: 'var(--dsw-radius-sm, 4px)',
    cursor: 'pointer',
    lineHeight: 1,
  },
} satisfies Record<string, React.CSSProperties>;
