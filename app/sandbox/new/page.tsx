// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { NewObligationView } from "@/app/sandbox/_views/NewObligationView";

export default function Page() {
  return <NewObligationView />;
}
