/**
 * Screen reader announcements through one polite live region, so status changes
 * ("3 pages added") are heard without moving focus.
 */
let region: HTMLElement | null = null;

export function mountAnnouncer(parent: HTMLElement = document.body): void {
  if (region) return;
  region = document.createElement("div");
  region.className = "visually-hidden";
  region.setAttribute("role", "status");
  region.setAttribute("aria-live", "polite");
  parent.append(region);
}

export function announce(message: string): void {
  if (!region) return;
  // Clearing first makes repeated identical messages get announced again.
  region.textContent = "";
  window.setTimeout(() => {
    if (region) region.textContent = message;
  }, 50);
}
