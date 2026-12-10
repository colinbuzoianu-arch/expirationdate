// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { TodayView } from "@/app/sandbox/_views/TodayView";

export default function Page() {
  return <TodayView />;
}
