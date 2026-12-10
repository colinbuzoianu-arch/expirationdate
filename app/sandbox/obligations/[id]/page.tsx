// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { ObligationDetailView } from "@/app/sandbox/_views/ObligationDetailView";

export default function Page() {
  return <ObligationDetailView />;
}
