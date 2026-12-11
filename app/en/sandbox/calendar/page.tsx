// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { CalendarView } from "@/app/sandbox/_views/CalendarView";

export default function Page() {
  return <CalendarView />;
}
