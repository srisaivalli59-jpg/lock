/**
 * Returns true on every fresh app entry/page load so the opening cinematic
 * plays automatically each time the user enters LOCK!.
 * Only bypasses when ?autostart=1 is explicitly provided in the query string.
 */
export function shouldShowIntroOnLoad(search: string): boolean {
  try {
    const params = new URLSearchParams(search);
    if (params.get('autostart') === '1') {
      return false;
    }
  } catch {
    // Ignore malformed query strings
  }
  return true;
}
