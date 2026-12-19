/** "Aneesudheen K" -> "AK". Falls back to "A" for an empty name. */
export function initials(name: string): string {
  const letters = name.trim().split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return letters || "A";
}
