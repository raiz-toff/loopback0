'use client';

import React from 'react';
import { cn, type DeviceStatus, type LinkMode } from './topology-types';

export interface CableBadgeProps {
  mode?: LinkMode;
  speed?: string;
  status?: DeviceStatus;
  animated?: boolean;
  label?: string;
  variant?: 'badge' | 'wire' | 'pill';
  className?: string;
}

export const MODE_LABEL: Record<LinkMode, string> = {
  trunk: 'Trunk (802.1Q)',
  access: 'Access Port',
  routed: 'Routed L3',
  tunnel: 'Overlay Tunnel',
  peering: 'eBGP Peering',
  stack: 'StackWise Backplane',
};

export const CABLE_STATUS_COLOR: Record<DeviceStatus, string> = {
  up: 'bg-foreground',
  degraded: 'bg-muted-foreground',
  down: 'bg-muted-foreground/45',
  planned: 'bg-muted-foreground/60',
  unknown: 'bg-muted-foreground/35',
};

export function CableBadge({
  mode = 'trunk',
  speed = '10G',
  status = 'up',
  animated = false,
  label,
  variant = 'badge',
  className,
}: CableBadgeProps) {
  if (variant === 'wire') {
    return (
      <div className={cn('relative my-0.5 flex w-full items-center justify-center', className)}>
        <div
          className={cn(
            'w-full transition-colors',
            mode === 'trunk' && 'h-1.5 border-y border-foreground/40 bg-muted',
            mode === 'tunnel' && 'h-0 border-b border-dashed border-foreground/45',
            mode === 'peering' && 'h-0 border-b border-dotted border-foreground/45',
            mode === 'stack' && 'h-1 rounded-xs bg-foreground/70',
            mode !== 'trunk' &&
              mode !== 'tunnel' &&
              mode !== 'peering' &&
              mode !== 'stack' &&
              cn('h-px', CABLE_STATUS_COLOR[status]),
          )}
        />

        <div className="absolute flex items-center gap-1.5 rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[10.5px] font-medium tracking-tight">
          {animated && (
            <span className="size-1.5 animate-ping rounded-full bg-foreground" />
          )}
          <span className="text-foreground">{label || speed}</span>
          {mode === 'trunk' && (
            <span className="font-sans text-[10px] text-muted-foreground">
              trunk
            </span>
          )}
          {mode === 'tunnel' && (
            <span className="font-sans text-[10px] text-muted-foreground">
              tunnel
            </span>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'pill') {
    return (
      <span className={cn('relative inline-flex shrink-0 items-center justify-center px-1', className)}>
        <span
          className={cn(
            'w-8',
            mode === 'trunk' && 'h-1 border-y border-foreground/40 bg-transparent',
            mode === 'tunnel' && 'h-0 border-b border-dashed border-foreground/45',
            mode === 'peering' && 'h-0 border-b border-dotted border-foreground/45',
            mode !== 'trunk' &&
              mode !== 'tunnel' &&
              mode !== 'peering' &&
              cn('h-px', CABLE_STATUS_COLOR[status]),
          )}
        />
        <span className="absolute flex items-center gap-1 rounded-sm border border-border bg-background px-1.5 py-0.2 font-mono text-[9px] font-medium">
          <span>{label || speed}</span>
        </span>
      </span>
    );
  }

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-sm border border-border bg-card px-2 py-0.5 font-mono text-xs font-medium transition-colors',
        className,
      )}
    >
      <span className="relative flex size-1.5">
        {animated && (
          <span
            className={cn(
              'absolute inline-flex h-full w-full animate-ping rounded-full opacity-75',
              CABLE_STATUS_COLOR[status],
            )}
          />
        )}
        <span
          className={cn(
            'relative inline-flex size-1.5 rounded-full',
            CABLE_STATUS_COLOR[status],
          )}
        />
      </span>
      <span className="font-medium text-foreground">{label || speed}</span>
      <span className="border-l border-border pl-2 font-sans text-[11px] font-normal text-muted-foreground">
        {MODE_LABEL[mode]}
      </span>
    </div>
  );
}
