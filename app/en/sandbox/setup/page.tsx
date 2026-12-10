// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { SetupView } from "@/app/sandbox/_views/SetupView";

export default function Page() {
  return <SetupView />;
}
