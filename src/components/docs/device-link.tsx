'use client';

import React from 'react';
import {
  Server,
  Network,
  Router,
  Shield,
  Laptop,
  Cloud,
  HardDrive,
  type LucideIcon,
} from 'lucide-react';
import { cn, type DeviceStatus } from './topology-types';
import { CableBadge, type CableBadgeProps } from './cable-badge';

export type DeviceRole =
  | 'host'
  | 'server'
  | 'switch'
  | 'router'
  | 'firewall'
  | 'cloud'
  | 'storage'
  | 'endpoint'
  | string;

export interface InlineDevice {
  name: string;
  role?: DeviceRole;
  icon?: React.ReactNode | string;
  port?: string;
  ip?: string;
  status?: DeviceStatus;
}

export type InlineCable = CableBadgeProps;

export interface DeviceLinkProps {
  from: InlineDevice;
  to: InlineDevice;
  cable?: CableBadgeProps;
  variant?: 'card' | 'inline';
  className?: string;
}

const ROLE_ICONS: Record<string, LucideIcon> = {
  host: Laptop,
  endpoint: Laptop,
  server: Server,
  switch: Network,
  router: Router,
  firewall: Shield,
  cloud: Cloud,
  storage: HardDrive,
};

const STATUS_DOT: Record<DeviceStatus, string> = {
  up: 'bg-foreground',
  degraded: 'bg-muted-foreground',
  down: 'border border-muted-foreground bg-transparent',
  planned: 'border border-dashed border-foreground/60 bg-transparent',
  unknown: 'bg-muted-foreground/40',
};

function renderDeviceIcon(
  icon: React.ReactNode | string | undefined,
  role: string | undefined,
  className?: string,
): React.ReactNode {
  if (React.isValidElement(icon)) {
    return icon;
  }
  if (typeof icon === 'string') {
    const trimmed = icon.trim();
    if (trimmed.startsWith('<svg')) {
      return (
        <span
          className={cn(
            'inline-flex shrink-0 items-center justify-center [&>svg]:size-full [&>svg]:max-h-full [&>svg]:max-w-full',
            className,
          )}
          dangerouslySetInnerHTML={{ __html: trimmed }}
        />
      );
    }
    if (
      trimmed.startsWith('/') ||
      trimmed.startsWith('http') ||
      trimmed.startsWith('data:') ||
      trimmed.endsWith('.svg') ||
      trimmed.endsWith('.png') ||
      trimmed.endsWith('.webp')
    ) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={trimmed}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className={cn('max-h-full max-w-full shrink-0 object-contain', className)}
        />
      );
    }
  }

  const RoleIcon = (role && ROLE_ICONS[role]) || Server;
  return <RoleIcon className={cn('shrink-0 text-foreground/80', className)} />;
}

export function DeviceLink({
  from,
  to,
  cable = {},
  variant = 'card',
  className,
}: DeviceLinkProps) {
  if (variant === 'inline') {
    return (
      <span
        className={cn(
          'my-1 inline-flex items-center gap-2 rounded-md bg-card px-2 py-0.5 align-middle font-sans text-xs text-foreground ring-1 ring-foreground/10 select-none dark:ring-white/10',
          className,
        )}
      >
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span
            className={cn(
              'size-1.5 shrink-0 rounded-full',
              STATUS_DOT[from.status ?? 'up'],
            )}
          />
          {renderDeviceIcon(from.icon, from.role, 'size-3.5')}
          <span>{from.name}</span>
          {from.port && (
            <span className="rounded-sm bg-muted px-1 font-mono text-[10px] text-muted-foreground">
              {from.port}
            </span>
          )}
        </span>

        <CableBadge {...cable} variant="pill" />

        <span className="inline-flex items-center gap-1.5 font-medium">
          {to.port && (
            <span className="rounded-sm bg-muted px-1 font-mono text-[10px] text-muted-foreground">
              {to.port}
            </span>
          )}
          {renderDeviceIcon(to.icon, to.role, 'size-3.5')}
          <span>{to.name}</span>
          <span
            className={cn(
              'size-1.5 shrink-0 rounded-full',
              STATUS_DOT[to.status ?? 'up'],
            )}
          />
        </span>
      </span>
    );
  }

  return (
    <div
      className={cn(
        'not-prose relative my-4 flex max-w-full items-center justify-between gap-3 overflow-hidden rounded-lg bg-card px-4 py-3 font-sans text-foreground ring-1 ring-foreground/10 select-none dark:ring-white/10',
        className,
      )}
    >
      {/* Device A */}
      <div className="flex shrink-0 items-center gap-2.5">
        <div className="relative flex size-9 items-center justify-center rounded-md border border-border bg-muted/50 p-1.5 text-foreground">
          {renderDeviceIcon(from.icon, from.role, 'size-5')}
          <span
            className={cn(
              'absolute -top-1 -right-1 size-2 rounded-full ring-2 ring-background',
              STATUS_DOT[from.status ?? 'up'],
            )}
            title={`Status: ${from.status ?? 'up'}`}
          />
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-medium tracking-tight sm:text-[13px]">
            {from.name}
          </span>
          <div className="mt-0.5 flex items-center gap-1.5">
            {from.ip && (
              <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                {from.ip}
              </span>
            )}
            {from.role && (
              <span className="font-mono text-[10.5px] text-muted-foreground">
                {from.role}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Interconnect Cable */}
      <div className="flex min-w-[110px] flex-1 flex-col items-center justify-center px-2">
        <div className="mb-1 flex w-full items-center justify-between px-1 font-mono text-[10.5px] text-muted-foreground">
          <span>{from.port || 'port'}</span>
          <span>{to.port || 'port'}</span>
        </div>

        <CableBadge {...cable} variant="wire" />

        <div className="mt-1 font-mono text-[10px] text-muted-foreground">
          {cable.mode || 'access'}
        </div>
      </div>

      {/* Device B */}
      <div className="flex shrink-0 items-center gap-2.5">
        <div className="flex flex-col text-right">
          <span className="text-xs font-medium tracking-tight sm:text-[13px]">
            {to.name}
          </span>
          <div className="mt-0.5 flex items-center justify-end gap-1.5">
            {to.role && (
              <span className="font-mono text-[10.5px] text-muted-foreground">
                {to.role}
              </span>
            )}
            {to.ip && (
              <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                {to.ip}
              </span>
            )}
          </div>
        </div>
        <div className="relative flex size-9 items-center justify-center rounded-md border border-border bg-muted/50 p-1.5 text-foreground">
          {renderDeviceIcon(to.icon, to.role, 'size-5')}
          <span
            className={cn(
              'absolute -top-1 -right-1 size-2 rounded-full ring-2 ring-background',
              STATUS_DOT[to.status ?? 'up'],
            )}
            title={`Status: ${to.status ?? 'up'}`}
          />
        </div>
      </div>
    </div>
  );
}
