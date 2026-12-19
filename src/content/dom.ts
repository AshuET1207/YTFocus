export interface MountSpec {
  /** Unique id; also used to detect whether we are still in the page. */
  id: string;
  /** Where to inject. Return null while it doesn't exist yet. */
  parent: () => Element | null;
  build: () => HTMLElement;
  position?: "prepend" | "append";
}

/**
 * Injects an element and keeps it there: waits for the parent to appear,
 * re-injects if YouTube re-renders it away. Returns a cleanup function that
 * stops watching and removes the element. Use inside onVideoChange.
 */
export function keepMounted(spec: MountSpec): () => void {
  const check = () => {
    const parent = spec.parent();
    if (!parent) return;
    const existing = document.getElementById(spec.id);
    if (existing && parent.contains(existing)) return;
    existing?.remove();
    const el = spec.build();
    el.id = spec.id;
    if (spec.position === "append") parent.append(el);
    else parent.prepend(el);
  };

  // Throttle (not debounce): YouTube mutates constantly, and a debounce
  // could starve forever.
  let timer: number | undefined;
  const schedule = () => {
    if (timer !== undefined) return;
    timer = window.setTimeout(() => {
      timer = undefined;
      check();
    }, 150);
  };

  const observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  check();

  return () => {
    observer.disconnect();
    if (timer !== undefined) clearTimeout(timer);
    document.getElementById(spec.id)?.remove();
  };
}

/** Resolves with the element once it exists, or null after timeoutMs. */
export function waitForElement<T extends Element = Element>(
  selector: string,
  timeoutMs = 5000,
): Promise<T | null> {
  return new Promise((resolve) => {
    const found = document.querySelector<T>(selector);
    if (found) return resolve(found);
    const observer = new MutationObserver(() => {
      const el = document.querySelector<T>(selector);
      if (el) {
        observer.disconnect();
        clearTimeout(timer);
        resolve(el);
      }
    });
    const timer = window.setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeoutMs);
    observer.observe(document.documentElement, { childList: true, subtree: true });
  });
}