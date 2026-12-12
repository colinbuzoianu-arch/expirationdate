// QR codes as one SVG path — crisp at any print size, no canvas, works on the
// server and in the browser. Error correction "M" (15 %): survives a
// scratched or dusty sticker on a machine without making the code dense.

import qrcode from "qrcode-generator";

export interface QrMatrix {
  /** Modules per side, without the quiet zone. */
  size: number;
  /** One path of 1×1 squares in module units, offset by the quiet zone. */
  path: string;
  /** Modules per side including the 4-module quiet zone. */
  viewBox: number;
}

const QUIET = 4;

export function qrMatrix(text: string): QrMatrix {
  const qr = qrcode(0, "M");
  // Tag links are plain ASCII (site URL, cuid, base64url), so Byte mode is exact.
  qr.addData(text, "Byte");
  qr.make();
  const size = qr.getModuleCount();
  const parts: string[] = [];
  for (let r = 0; r < size; r++) {
    let c = 0;
    while (c < size) {
      if (!qr.isDark(r, c)) {
        c++;
        continue;
      }
      // Merge horizontal runs into one rectangle: a much shorter path.
      const start = c;
      while (c < size && qr.isDark(r, c)) c++;
      parts.push(`M${start + QUIET} ${r + QUIET}h${c - start}v1h${start - c}z`);
    }
  }
  return { size, path: parts.join(""), viewBox: size + QUIET * 2 };
}
