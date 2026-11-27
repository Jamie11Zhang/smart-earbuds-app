/**
 * Tiny class-name joiner. Filters out falsy values so conditional
 * classes can be written inline without a dependency.
 */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}
