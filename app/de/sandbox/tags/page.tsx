// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { TagsView } from "@/app/sandbox/_views/TagsView";

export default function Page() {
  return <TagsView />;
}
