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
              background: '#18181b',
              primaryColor: '#18181b',
              primaryTextColor: '#fafafa',
              primaryBorderColor: '#3f3f46',
              secondaryColor: '#09090b',
              secondaryTextColor: '#fafafa',
              secondaryBorderColor: '#27272a',
              tertiaryColor: '#122539',
              tertiaryTextColor: '#fafafa',
              tertiaryBorderColor: '#58a9e9',
              lineColor: '#58a9e9',
              textColor: '#fafafa',
              mainBkg: '#18181b',
              nodeBorder: '#3f3f46',
              clusterBkg: '#09090b',
              clusterBorder: '#27272a',
              titleColor: '#fafafa',
              edgeLabelBackground: '#18181b',
              actorBkg: '#09090b',
              actorBorder: '#3f3f46',
              actorTextColor: '#fafafa',
              actorLineColor: '#3f3f46',
              signalColor: '#58a9e9',
              signalTextColor: '#fafafa',
              labelBoxBkgColor: '#18181b',
              labelBoxBorderColor: '#3f3f46',
              labelTextColor: '#fafafa',
              loopTextColor: '#a1a1aa',
              noteBkgColor: '#18181b',
              noteBorderColor: '#3f3f46',
              noteTextColor: '#fafafa',
              activationBkgColor: '#122539',
              activationBorderColor: '#58a9e9',
              sequenceNumberColor: '#fafafa',
            }
          : {
              darkMode: false,
              background: '#f8f8f6',
              primaryColor: '#ffffff',
              primaryTextColor: '#09090b',
              primaryBorderColor: '#cdcdc8',
              secondaryColor: '#efefec',
              secondaryTextColor: '#09090b',
              secondaryBorderColor: '#e2e2de',
              tertiaryColor: '#f0f8ff',
              tertiaryTextColor: '#09090b',
              tertiaryBorderColor: '#0a71b1',
              lineColor: '#0a71b1',
              textColor: '#09090b',
              mainBkg: '#ffffff',
              nodeBorder: '#cdcdc8',
              clusterBkg: '#efefec',
              clusterBorder: '#e2e2de',
              titleColor: '#09090b',
              edgeLabelBackground: '#f8f8f6',
              actorBkg: '#ffffff',
              actorBorder: '#cdcdc8',
              actorTextColor: '#09090b',
              actorLineColor: '#d4d4d8',
              signalColor: '#0a71b1',
              signalTextColor: '#09090b',
              labelBoxBkgColor: '#ffffff',
              labelBoxBorderColor: '#cdcdc8',
              labelTextColor: '#09090b',
              loopTextColor: '#52525b',
              noteBkgColor: '#efefec',
              noteBorderColor: '#e2e2de',
              noteTextColor: '#09090b',
              activationBkgColor: '#dceefe',
              activationBorderColor: '#0a71b1',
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
      className="my-6 flex justify-center overflow-x-auto rounded-xl border border-border bg-card/50 p-4 sm:p-6 [&_svg]:h-auto [&_svg]:max-w-full"
      // svg produced by mermaid from trusted, authored diagram source
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
