type UltrakorSocialKind = "instagram" | "telegram" | "vk" | "youtube";

export function UltrakorSocialIcon({ kind }: { kind: UltrakorSocialKind }) {
  if (kind === "youtube") {
    return <svg aria-hidden="true" viewBox="0 0 24 24"><path fillRule="evenodd" d="M7 5.25h10A4.75 4.75 0 0 1 21.75 10v4A4.75 4.75 0 0 1 17 18.75H7A4.75 4.75 0 0 1 2.25 14v-4A4.75 4.75 0 0 1 7 5.25Zm3 3.25v7l6-3.5-6-3.5Z" /></svg>;
  }

  if (kind === "telegram") {
    return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M16.906 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635Z" transform="translate(-1.68 -3.14) scale(1.2)" /></svg>;
  }

  if (kind === "instagram") {
    return <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="4.5" y="4.5" width="15" height="15" rx="4.25" fill="none" stroke="#fff" strokeWidth="2" /><circle cx="12" cy="12" r="3.5" fill="none" stroke="#fff" strokeWidth="2" /><circle cx="17.5" cy="6.75" r="1.2" /></svg>;
  }

  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4.7 7.2h2.6c.1 4.1 1.8 5.9 3.1 6.3V7.2h2.5v3.5c1.3-.1 2.7-1.8 3.1-3.5h2.5c-.4 2.1-1.8 3.8-3 4.6 1.2.6 2.8 2.1 3.5 4.7h-2.7c-.5-1.6-1.8-2.9-3.4-3v3h-.4c-5.1 0-8-3.5-8.2-9.3Z" transform="translate(-1.2 -1.2) scale(1.1)" /></svg>;
}
