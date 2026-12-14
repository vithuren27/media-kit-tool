/** Tiny DOM helper. Text is always set with textContent, never parsed as HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Builds an element from mixed text and nodes, e.g. a sentence with a link in it. */
export function rich<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string>, parts: (string | Node)[]): HTMLElementTagNameMap[K] {
  const e = el(tag, attrs);
  for (const p of parts) e.append(typeof p === "string" ? document.createTextNode(p) : p);
  return e;
}
