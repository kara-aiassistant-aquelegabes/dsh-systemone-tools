declare module '@deepseek-ai/dsh-client-ui-primitives/client' {
  import type * as React from 'react';

  export interface SegmentedTabsItem {
    value: string;
    label: string;
    id: string;
    panelId: string;
  }

  export interface SegmentedTabsProps {
    items: readonly SegmentedTabsItem[];
    value: string;
    onChange: (value: string) => void;
    label: string;
  }

  export interface MenuItem {
    id: string;
    label: string;
    disabled?: boolean;
  }

  export interface MenuProps {
    open: boolean;
    anchor: React.ReactNode;
    items: readonly MenuItem[];
    selectedId?: string;
    onSelect: (id: string) => void;
    onClose: () => void;
    search?: {
      label: string;
      value: string;
      onChange: (value: string) => void;
      clearLabel: string;
      emptyMessage: string;
    };
    maxVisibleRows?: number;
    portal?: boolean;
    align?: 'start' | 'end';
    side?: 'top' | 'bottom';
  }

  export interface ButtonProps {
    id?: string;
    type?: 'button' | 'submit' | 'reset';
    variant?: 'primary' | 'ghost' | 'outline' | 'toolbar';
    size?: 'md' | 'sm';
    icon?: React.ReactNode;
    disabled?: boolean;
    onClick?: () => void;
    style?: React.CSSProperties;
    title?: string;
    children?: React.ReactNode;
    'aria-label'?: string;
    'aria-haspopup'?: 'menu';
    'aria-expanded'?: boolean;
    'aria-controls'?: string;
  }

  export interface TooltipProps {
    label: string;
    side?: 'top' | 'right' | 'bottom' | 'left';
    children?: React.ReactNode;
  }

  export interface IconProps {
    size?: number;
  }

  export interface InputProps {
    id?: string;
    type?: string;
    inputMode?: 'decimal' | 'numeric' | 'text';
    style?: React.CSSProperties;
    value?: string;
    placeholder?: string;
    disabled?: boolean;
    min?: number;
    max?: number;
    step?: number;
    onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  }

  export interface SwitchProps {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
    disabled?: boolean;
    title?: string;
    describedBy?: string;
  }

  export const SegmentedTabs: React.ComponentType<SegmentedTabsProps>;
  export const Menu: React.ComponentType<MenuProps>;
  export const Button: React.ComponentType<ButtonProps>;
  export const Tooltip: React.ComponentType<TooltipProps>;
  export const Input: React.ComponentType<InputProps>;
  export const Switch: React.ComponentType<SwitchProps>;
  export const IconRefreshOutlineRegular: React.ComponentType<IconProps>;

  export interface TagProps {
    tone?: 'outline' | 'solid' | 'neutral' | 'quiet' | 'success' | 'info' | 'warning' | 'danger';
    children?: React.ReactNode;
  }

  export const Tag: React.ComponentType<TagProps>;
}
