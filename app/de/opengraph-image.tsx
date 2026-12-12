import { landingOgImage, OG_SIZE } from "@/lib/landing/ogImage";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "GED — Get Expiration Date";

export default function Image() {
  return landingOgImage("de");
}
