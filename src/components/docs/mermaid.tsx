'use client';

import { useEffect, useId, useState } from 'react';
import { useTheme } from 'next-themes';

// Renders a Mermaid diagram on the client, themed to IndexOfRajkumar's
// Pure-Neutral base-mira + Chromatic Night Blue signal palette.
export function Mermaid({ chart }: { chart: string }) {
  const id = useId();
  const [svg, setSvg] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    let cancelled = false;
    const isDark = resolvedTheme === 'dark';

    async function render() {
      const mermaid = (await import('mermaid')).default;
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        fontFamily: 'var(--font-sans), system-ui, sans-serif',
        theme: 'base',
        themeVariables: isDark
          ? {
              darkMode: true,
              background: '#111111',
              mainBkg: '#171717',
              primaryColor: '#171717',
              primaryTextColor: '#fafafa',
              primaryBorderColor: '#2e2e2e',
              secondaryColor: '#262626',
              secondaryTextColor: '#fafafa',
              secondaryBorderColor: '#222222',
              tertiaryColor: '#171717',
              tertiaryTextColor: '#fafafa',
              tertiaryBorderColor: '#2e2e2e',
              clusterBkg: '#0a0a0a',
              clusterBorder: '#222222',
              nodeBorder: '#2e2e2e',
              lineColor: '#58a9e9',
              signalColor: '#58a9e9',
              signalTextColor: '#fafafa',
              textColor: '#fafafa',
              titleColor: '#fafafa',
              edgeLabelBackground: '#111111',
              actorBkg: '#171717',
              actorBorder: '#2e2e2e',
              actorTextColor: '#fafafa',
              actorLineColor: '#58a9e9',
              labelBoxBkgColor: '#171717',
              labelBoxBorderColor: '#2e2e2e',
              labelTextColor: '#fafafa',
              loopTextColor: '#a1a1a1',
              noteBkgColor: '#171717',
              noteBorder: '#2e2e2e',
              noteTextColor: '#fafafa',
              activationBkgColor: '#262626',
              activationBorderColor: '#58a9e9',
              sequenceNumberColor: '#fafafa',
            }
          : {
              darkMode: false,
              background: '#fafafa',
              mainBkg: '#ffffff',
              primaryColor: '#ffffff',
              primaryTextColor: '#171717',
              primaryBorderColor: '#d4d4d4',
              secondaryColor: '#f5f5f5',
              secondaryTextColor: '#171717',
              secondaryBorderColor: '#e5e5e5',
              tertiaryColor: '#ffffff',
              tertiaryTextColor: '#171717',
              tertiaryBorderColor: '#d4d4d4',
              clusterBkg: '#fafafa',
              clusterBorder: '#e5e5e5',
              nodeBorder: '#d4d4d4',
              lineColor: '#0a71b1',
              signalColor: '#0a71b1',
              signalTextColor: '#171717',
              textColor: '#171717',
              titleColor: '#171717',
              edgeLabelBackground: '#fafafa',
              actorBkg: '#ffffff',
              actorBorder: '#d4d4d4',
              actorTextColor: '#171717',
              actorLineColor: '#0a71b1',
              labelBoxBkgColor: '#ffffff',
              labelBoxBorderColor: '#d4d4d4',
              labelTextColor: '#171717',
              loopTextColor: '#737373',
              noteBkgColor: '#f5f5f5',
              noteBorder: '#e5e5e5',
              noteTextColor: '#171717',
              activationBkgColor: '#f5f5f5',
              activationBorderColor: '#0a71b1',
              sequenceNumberColor: '#171717',
            },
      });

      try {
        const { svg } = await mermaid.render(
          'mermaid-' + id.replace(/[^a-zA-Z0-9]/g, ''),
          chart,
        );
        if (!cancelled) {
          setError(null);
          setSvg(svg);
        }
      } catch (err) {
        if (!cancelled) {
          setSvg('');
          setError((err as Error).message);
        }
      }
    }

    void render();
    return () => {
      cancelled = true;
    };
  }, [chart, resolvedTheme, id]);

  if (error) {
    return (
      <pre className="my-4 overflow-x-auto rounded-lg border border-border bg-surface p-4 text-xs text-muted-foreground">
        Failed to render diagram:{'\n'}
        {error}
      </pre>
    );
  }

  return (
    <div
      className="my-6 flex justify-center overflow-x-auto rounded-lg border border-border bg-surface p-4 sm:p-6 [&_svg]:h-auto [&_svg]:max-w-full"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
