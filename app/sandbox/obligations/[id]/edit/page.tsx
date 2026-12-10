// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { EditObligationView } from "@/app/sandbox/_views/EditObligationView";

export default function Page() {
  return <EditObligationView />;
}
