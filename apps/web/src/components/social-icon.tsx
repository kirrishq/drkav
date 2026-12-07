import { useId } from "react";
import type { SiteNavigation } from "@drkav/content-contracts";

export function SocialIcon({ kind }: { kind: SiteNavigation["socialLinks"][number]["kind"] }) {
  const maskId = useId();
  if (kind === "youtube") {
    return <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      <path fillRule="evenodd" clipRule="evenodd" d="M6 0h12a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V6a6 6 0 0 1 6-6ZM9 7.5v9l8-4.5-8-4.5Z" />
    </svg>;
  }
  // The white tile and dark glyph become a single currentColor silhouette.
  const glyphs = {
    vk: <path d="M4.7 7.2h2.6c.1 4.1 1.8 5.9 3.1 6.3V7.2h2.5v3.5c1.3-.1 2.7-1.8 3.1-3.5h2.5c-.4 2.1-1.8 3.8-3 4.6 1.2.6 2.8 2.1 3.5 4.7h-2.7c-.5-1.6-1.8-2.9-3.4-3v3h-.4c-5.1 0-8-3.5-8.2-9.3Z" />,
    instagram: <path fillRule="evenodd" d="M9 5a4 4 0 0 0-4 4v6a4 4 0 0 0 4 4h6a4 4 0 0 0 4-4V9a4 4 0 0 0-4-4H9Zm0 1.5h6A2.5 2.5 0 0 1 17.5 9v6a2.5 2.5 0 0 1-2.5 2.5H9A2.5 2.5 0 0 1 6.5 15V9A2.5 2.5 0 0 1 9 6.5ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM16.2 7.3a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />,
    // Current Telegram paper plane, without the legacy folded-tail notch.
    telegram: <path d="M16.906 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635Z" />,
    // The shared rounded tile provides YouTube's container; keep one play symbol.
    youtube: <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <defs><mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
      <path fill="white" d="M6 0h12a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V6a6 6 0 0 1 6-6Z" />
      <g fill="black">{glyphs[kind]}</g>
    </mask></defs>
    <path mask={`url(#${maskId})`} d="M0 0h24v24H0Z" />
  </svg>;
}
