/** Tiny class-name joiner so we avoid an extra dependency like clsx. */

type ClassValue = string | number | null | undefined | false;

export function cn(...values: ClassValue[]): string {
  return values
    .filter((value): value is string => typeof value === "string" && value.length > 0)
    .join(" ");
}
