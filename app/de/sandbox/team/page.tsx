// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { TeamView } from "@/app/sandbox/_views/TeamView";

export default function Page() {
  return <TeamView />;
}
