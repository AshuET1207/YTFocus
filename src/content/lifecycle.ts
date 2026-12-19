export function isAlive(): boolean {
  try {
    return !!chrome.runtime?.id;
  } catch {
    return false;
  }
}

/** Calls onDead once, when the extension has been reloaded/updated under us. */
export function watchContext(onDead: () => void): void {
  const id = window.setInterval(() => {
    if (isAlive()) return;
    clearInterval(id);
    onDead();
  }, 2000);
}