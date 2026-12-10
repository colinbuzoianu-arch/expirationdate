// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { SettingsView } from "@/app/sandbox/_views/SettingsView";

export default function Page() {
  return <SettingsView />;
}
