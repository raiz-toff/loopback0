import type { ReactNode } from "react";

export default function DemoLabRoadmapLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh w-full max-w-full min-w-0 overflow-x-clip bg-background text-foreground antialiased">
      <main className="mx-auto flex min-h-dvh w-full max-w-7xl min-w-0 flex-col border-x border-line bg-background">
        {children}
      </main>
    </div>
  );
}
