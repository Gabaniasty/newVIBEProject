import { marked } from "marked";
import DOMPurify from "dompurify";

// Configure marked
marked.setOptions({
  gfm: true,
  breaks: true,
});

const YT_EMBED_HOST_RE = /^https:\/\/www\.(?:youtube|youtube-nocookie)\.com\/embed\/[\w-]{6,20}(?:\?[^"'<>\s]*)?$/;
const YT_WATCH_RE =
  /https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,20})/i;
const IMG_RE = /^https?:\/\/[^\s<>"']+\.(?:png|jpg|jpeg|gif|webp|avif)(?:\?[^"'<>\s]*)?$/i;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Pre-process bare URL lines into media HTML for auto-embed.
function autoEmbed(md: string): string {
  const lines = md.split(/\r?\n/);
  return lines
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || /\s/.test(trimmed)) return line;
      // Only if the line is purely a URL
      if (!/^https?:\/\/\S+$/.test(trimmed)) return line;

      const yt = YT_WATCH_RE.exec(trimmed);
      if (yt) {
        const id = yt[1];
        const safeId = encodeURIComponent(id);
        return `\n\n<div class="yt-embed" data-video-id="${safeId}"></div>\n\n`;
      }
      if (IMG_RE.test(trimmed)) {
        return `\n\n<img src="${escapeHtml(trimmed)}" loading="lazy" referrerpolicy="no-referrer" class="post-image" alt="" />\n\n`;
      }
      return line;
    })
    .join("\n");
}

// Post-process sanitized DOM to harden iframes (defense-in-depth).
function walkAndHarden(root: HTMLElement): void {
  const iframes = root.querySelectorAll("iframe");
  iframes.forEach((iframe) => {
    const src = iframe.getAttribute("src") ?? "";
    if (!YT_EMBED_HOST_RE.test(src)) {
      iframe.remove();
      return;
    }
    iframe.setAttribute("loading", "lazy");
    iframe.setAttribute("referrerpolicy", "no-referrer");
    iframe.setAttribute("allow", "accelerometer; encrypted-media; picture-in-picture");
    iframe.setAttribute("allowfullscreen", "true");
    iframe.setAttribute("frameborder", "0");
  });

  // Lite YouTube embeds: swap placeholder div with a clickable thumbnail
  const ytEmbeds = root.querySelectorAll("div.yt-embed[data-video-id]");
  ytEmbeds.forEach((el) => {
    const id = el.getAttribute("data-video-id");
    if (!id || !/^[\w-]{6,20}$/.test(id)) {
      el.remove();
      return;
    }
    el.innerHTML = `
      <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer nofollow" class="yt-lite" data-video-id="${id}">
        <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" loading="lazy" referrerpolicy="no-referrer" alt="YouTube video" />
        <span class="yt-play" aria-hidden="true">▶</span>
      </a>`;
  });

  // Force external links to open safely
  const links = root.querySelectorAll("a[href]");
  links.forEach((a) => {
    const href = a.getAttribute("href") ?? "";
    if (/^https?:\/\//i.test(href)) {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer nofollow");
    }
  });

  // Inline @username mentions (text-node walk)
  const mentionRe = /(^|[^a-zA-Z0-9_])@([a-zA-Z0-9_]{3,32})/g;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const toProcess: Text[] = [];
  let node = walker.nextNode();
  while (node) {
    toProcess.push(node as Text);
    node = walker.nextNode();
  }
  for (const text of toProcess) {
    if (!text.textContent) continue;
    if (!mentionRe.test(text.textContent)) {
      mentionRe.lastIndex = 0;
      continue;
    }
    mentionRe.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    while ((match = mentionRe.exec(text.textContent)) !== null) {
      const [whole, prefix, name] = match;
      const start = match.index + prefix.length;
      if (start > lastIdx) {
        frag.appendChild(document.createTextNode(text.textContent.slice(lastIdx, start)));
      }
      const link = document.createElement("a");
      link.className = "mention";
      link.href = `/profile/u/${name.toLowerCase()}`;
      link.textContent = `@${name}`;
      frag.appendChild(link);
      lastIdx = start + whole.length - prefix.length;
    }
    if (lastIdx < text.textContent.length) {
      frag.appendChild(document.createTextNode(text.textContent.slice(lastIdx)));
    }
    text.parentNode?.replaceChild(frag, text);
  }
}

export function renderMarkdownToHtml(md: string): string {
  const processed = autoEmbed(md ?? "");
  const rawHtml = marked.parse(processed, { async: false }) as string;
  const clean = DOMPurify.sanitize(rawHtml, {
    ADD_TAGS: ["iframe"],
    ADD_ATTR: [
      "allow",
      "allowfullscreen",
      "frameborder",
      "referrerpolicy",
      "loading",
      "data-video-id",
    ],
    FORBID_TAGS: ["style", "script"],
    FORBID_ATTR: ["onerror", "onclick", "onload", "onmouseover", "onfocus"],
  });

  // Second-pass hardening in a detached container
  const container = document.createElement("div");
  container.innerHTML = clean;
  walkAndHarden(container);
  return container.innerHTML;
}
