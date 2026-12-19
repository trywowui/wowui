import { Avatar, type AvatarProps } from "./ui/avatar"
import { cn } from "./cn"

/* Every person in a widget is an illustrated face, never a photo of a real person and never
 * bare initials. Nineteen faces: f1–f9 (feminine) and m1–m10 (masculine), each on its own pastel ground. */
export const FACES = [
  "f1",
  "f2",
  "f3",
  "f4",
  "f5",
  "f6",
  "f7",
  "f8",
  "f9",
  "m1",
  "m2",
  "m3",
  "m4",
  "m5",
  "m6",
  "m7",
  "m8",
  "m9",
  "m10",
] as const
export type FaceId = (typeof FACES)[number]

// Where the face images live. Items that show faces call setFaceBase(asset("faces/")) with their own asset
// folder; to host the files yourself, call it once with your folder (for example "/faces/").
let faceBase = "/faces/"
export function setFaceBase(base: string) {
  faceBase = base.endsWith("/") ? base : `${base}/`
}
export const faceSrc = (id: FaceId) => `${faceBase}${id}.webp`

/** A stable face for any name or index, so the same person keeps the same face. */
export function faceFor(key: string | number): FaceId {
  const n =
    typeof key === "number"
      ? key
      : [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
  return FACES[Math.abs(n) % FACES.length]
}

export interface FaceAvatarProps extends Omit<AvatarProps, "src" | "children"> {
  /** A face id, or any name/index to pick one deterministically. */
  who: FaceId | string | number
}

/** The kit's Avatar showing a face. */
export function FaceAvatar({ who, className, alt, ...props }: FaceAvatarProps) {
  const id =
    typeof who === "string" && (FACES as readonly string[]).includes(who)
      ? (who as FaceId)
      : faceFor(who)
  return (
    <Avatar
      {...props}
      src={faceSrc(id)}
      alt={alt ?? ""}
      draggable={false}
      className={cn("shrink-0 bg-(--ant-color-fill-tertiary)", className)}
    />
  )
}
