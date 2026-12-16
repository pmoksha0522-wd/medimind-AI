/**
 * Merges conditional class names into a single space-delimited string.
 * @param  {...(string | false | null | undefined | Array)} inputs
 * @returns {string}
 */
export function cn(...inputs) {
  return inputs
    .flat(Infinity)
    .filter((item) => typeof item === "string" && item.trim().length > 0)
    .join(" ");
}
