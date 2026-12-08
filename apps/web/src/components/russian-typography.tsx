"use client";

import { useEffect } from "react";
import { formatRussianText } from "@drkav/ui";

/** Covers CMS copy, dialogs and client navigation without rewriting markup. */
export function RussianTypography() {
  useEffect(() => {
    const excluded = 'script,style,noscript,textarea,input,pre,code,svg,[contenteditable]:not([contenteditable="false"]),[data-no-typography]';
    const format = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.parentElement?.closest(excluded)) return;
        const value = node.nodeValue || "";
        // Two passes also handle adjacent short words: «и в клинике».
        const next = formatRussianText(formatRussianText(value));
        if (next !== value) node.nodeValue = next;
        return;
      }
      if (node instanceof Element && node.closest(excluded)) return;
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      let text: Node | null;
      while ((text = walker.nextNode())) format(text);
    };
    format(document.body);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "characterData") format(record.target);
        else record.addedNodes.forEach(format);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);
  return null;
}
