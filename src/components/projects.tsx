import { projects } from "@/data/profile";
import { Panel, PanelHeader, PanelTitle } from "./panel";
import { PackageIcon } from "./icons";
import { MarrowMark } from "./marrow-mark";

/** Each project's own mark where it has one; projects without a mark keep the generic package. */
const MARKS: Record<string, React.ReactNode> = {
  // Marrow's fibre strand (18 x 9 pixels, drawn at 1px per pixel so it stays crisp).
  Marrow: <MarrowMark className="h-[9px] w-[18px]" />,
  // MileWage's coin, the small-size cut made for icons.
  // eslint-disable-next-line @next/next/no-img-element
  MileWage: <img src="/img/milewage/symbol-small.svg" alt="" width={16} height={16} className="size-4" />,
};

export default function Projects() {
  return (
    <Panel id="projects">
      <PanelHeader>
        <PanelTitle>
          Projects
        </PanelTitle>
      </PanelHeader>

      <ul>
        {projects.map((p, i) => (
          <li
            key={p.name}
            className={i < projects.length - 1 ? "border-b border-line" : ""}
          >
            <div className="flex items-start pr-2">
              <span className="mx-4 mt-4 flex size-6 shrink-0 items-center justify-center rounded-md border border-muted-foreground/15 bg-muted ring-1 ring-line ring-offset-1 ring-offset-background [&_svg]:size-4 [&_svg]:text-muted-foreground">
                {MARKS[p.name] ?? <PackageIcon />}
              </span>
              <div className="min-w-0 flex-1 border-l border-dashed border-line p-4">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="text-sm font-medium">{p.name}</h3>
                  <span className="font-mono text-xs text-muted-foreground uppercase">
                    {p.kind} · {p.stack}
                  </span>
                </div>
                <p className="mt-1.5 max-w-[56ch] text-pretty text-sm leading-relaxed text-muted-foreground">
                  {p.description}
                </p>
                <p className="mt-2 flex gap-4 font-mono text-xs">
                  {p.source && (
                    <a
                      href={p.source}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      source ↗
                    </a>
                  )}
                  {p.docs && (
                    <a
                      href={p.docs}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      docs ↗
                    </a>
                  )}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
