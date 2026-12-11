// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { ScanView } from "@/app/sandbox/_views/ScanView";

export default function Page() {
  return <ScanView />;
}
