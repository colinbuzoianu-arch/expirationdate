// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { NotificationsView } from "@/app/sandbox/_views/NotificationsView";

export default function Page() {
  return <NotificationsView />;
}
