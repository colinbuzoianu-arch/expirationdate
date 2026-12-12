import { qrMatrix } from "@/lib/tags/qr";

export function QrCode({ value, className, title }: { value: string; className?: string; title?: string }) {
  const m = qrMatrix(value);
  return (
    <svg
      className={className}
      viewBox={`0 0 ${m.viewBox} ${m.viewBox}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={title ?? value}
    >
      <rect width={m.viewBox} height={m.viewBox} fill="#fff" />
      <path d={m.path} fill="#16211C" />
    </svg>
  );
}
