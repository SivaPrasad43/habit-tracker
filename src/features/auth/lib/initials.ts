/** Up to two letters for the avatar: "Maya Lin" gives "ML". */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words.at(-1)] : words;
  // Spread by code point so an emoji or accented letter is not cut in half.
  return picked.map((word) => [...(word ?? "")][0]?.toUpperCase()).join("");
}
