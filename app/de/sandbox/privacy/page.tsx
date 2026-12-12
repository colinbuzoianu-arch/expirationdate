// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { PrivacyView } from "@/app/sandbox/_views/PrivacyView";

export default function Page() {
  return <PrivacyView />;
}
