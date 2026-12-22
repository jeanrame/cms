/** Cuántos publicados de cada lista se adelantan en la portada. */
export function homePreviewCount(entryType: string) {
  if (entryType === "post") return 2;
  if (entryType === "event") return 1;
  return 3;
}
