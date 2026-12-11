// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { SubjectsView } from "@/app/sandbox/_views/SubjectsView";

export default function Page() {
  return <SubjectsView />;
}
