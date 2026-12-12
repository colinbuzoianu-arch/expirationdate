import { checkOgImage, OG_SIZE } from "@/lib/landing/ogImage";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "GED — free safety obligations check";

export default function Image() {
  return checkOgImage("ro");
}
