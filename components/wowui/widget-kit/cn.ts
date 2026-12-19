import { type ClassValue, clsx } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// A theme font size (text-(length:--ant-font-size-sm)) comes with its own line height class; a later font size
// replaces both, like a plain text-sm would
const twMerge = extendTailwindMerge<"arbitrary..line-height">({
  extend: {
    conflictingClassGroups: { "font-size": ["arbitrary..line-height"] },
  },
})

/** Joins class names and resolves Tailwind conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

/** Joins class groups as they are, without merging; Prettier sorts the classes inside each group. */
export const cx = (...groups: string[]) => groups.join(" ")
