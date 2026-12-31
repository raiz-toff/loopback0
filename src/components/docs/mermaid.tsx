'use client';

import { useEffect, useId, useState } from 'react';
import { useTheme } from 'next-themes';

// Renders a Mermaid diagram on the client, themed to the site's neutral + Night
// palette (PersonalDesignSystem). Fenced ```mermaid blocks are converted to
// <Mermaid chart="..." /> by the remark plugin in source.config.ts.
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
              background: '#171717',
              primaryColor: '#171717',
              primaryTextColor: '#fafafa',
              primaryBorderColor: '#3f3f46',
              secondaryColor: '#0f0f10',
              secondaryTextColor: '#fafafa',
              secondaryBorderColor: '#27272a',
              tertiaryColor: '#222225',
              tertiaryTextColor: '#fafafa',
              tertiaryBorderColor: '#52525b',
              lineColor: '#a1a1aa',
              textColor: '#fafafa',
              mainBkg: '#171717',
              nodeBorder: '#3f3f46',
              clusterBkg: '#0f0f10',
              clusterBorder: '#27272a',
              titleColor: '#fafafa',
              edgeLabelBackground: '#171717',
              actorBkg: '#0f0f10',
              actorBorder: '#3f3f46',
              actorTextColor: '#fafafa',
              actorLineColor: '#52525b',
              signalColor: '#d4d4d8',
              signalTextColor: '#fafafa',
              labelBoxBkgColor: '#171717',
              labelBoxBorderColor: '#3f3f46',
              labelTextColor: '#fafafa',
              loopTextColor: '#a1a1aa',
              noteBkgColor: '#171717',
              noteBorderColor: '#3f3f46',
              noteTextColor: '#fafafa',
              activationBkgColor: '#262626',
              activationBorderColor: '#71717a',
              sequenceNumberColor: '#fafafa',
            }
          : {
              darkMode: false,
              background: '#ffffff',
              primaryColor: '#ffffff',
              primaryTextColor: '#09090b',
              primaryBorderColor: '#d4d4d8',
              secondaryColor: '#f5f5f5',
              secondaryTextColor: '#09090b',
              secondaryBorderColor: '#e5e5e5',
              tertiaryColor: '#f5f5f5',
              tertiaryTextColor: '#09090b',
              tertiaryBorderColor: '#a1a1aa',
              lineColor: '#52525b',
              textColor: '#09090b',
              mainBkg: '#ffffff',
              nodeBorder: '#d4d4d8',
              clusterBkg: '#fafafa',
              clusterBorder: '#e5e5e5',
              titleColor: '#09090b',
              edgeLabelBackground: '#ffffff',
              actorBkg: '#ffffff',
              actorBorder: '#d4d4d8',
              actorTextColor: '#09090b',
              actorLineColor: '#a1a1aa',
              signalColor: '#27272a',
              signalTextColor: '#09090b',
              labelBoxBkgColor: '#ffffff',
              labelBoxBorderColor: '#d4d4d8',
              labelTextColor: '#09090b',
              loopTextColor: '#52525b',
              noteBkgColor: '#f5f5f5',
              noteBorderColor: '#e5e5e5',
              noteTextColor: '#09090b',
              activationBkgColor: '#f5f5f5',
              activationBorderColor: '#52525b',
              sequenceNumberColor: '#09090b',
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
      <pre className="my-4 overflow-x-auto rounded-lg border border-border bg-card p-4 text-xs text-muted-foreground">
        Failed to render diagram:{'\n'}
        {error}
      </pre>
    );
  }

  return (
    <div
      className="my-6 flex justify-center overflow-x-auto rounded-lg bg-card p-4 ring-1 ring-foreground/10 sm:p-6 dark:ring-white/10 [&_svg]:h-auto [&_svg]:max-w-full"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
