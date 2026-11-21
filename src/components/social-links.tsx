import { identity, socialLinks } from "@/data/profile";
import { Panel, PanelContent } from "./panel";
import ShareMenu from "./share-menu";
import SoundLink from "./sound-link";
import Tooltip from "./tooltip";
import {
  AwardIcon,
  GitHubIcon,
  LinkedInIcon,
} from "./icons";

const ICONS: Record<string, React.ReactNode> = {
  GitHub: <GitHubIcon className="size-4.5" />,
  LinkedIn: <LinkedInIcon className="size-4.5" />,
  Credly: <AwardIcon className="size-4.5" />,
};

const tileClass =
  "flex size-9 items-center justify-center rounded-lg border border-line bg-muted/40 text-foreground/80 transition-all hover:border-border hover:bg-muted hover:text-foreground active:scale-95";

export default function SocialLinks() {
  return (
    <Panel className="relative">
      <h2 className="sr-only">Social links</h2>
      <PanelContent className="flex items-center gap-1.5 p-2 sm:p-2.5">
        {socialLinks.map((item) => (
          <Tooltip
            key={item.name}
            label={`${item.name} (@${item.handle})`}
            side="top"
          >
            <SoundLink
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${item.name} — ${item.handle}`}
              className={tileClass}
            >
              {ICONS[item.name]}
            </SoundLink>
          </Tooltip>
        ))}

        <span className="mx-1 h-4 w-px bg-border/80" aria-hidden />

        {/* ShareMenu draws its own tooltip; wrapping it in a second one stacked two on hover. */}
        <ShareMenu
          title={`${identity.name} — ${identity.role}`}
          url="/"
          triggerClassName={tileClass}
          iconOnly
          label="Share profile"
        />
      </PanelContent>

    </Panel>
  );
}

