// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { ImportView } from "@/app/sandbox/_views/ImportView";

export default function Page() {
  return <ImportView />;
}
