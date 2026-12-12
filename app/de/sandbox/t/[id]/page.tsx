// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { TagPublicView } from "@/app/sandbox/_views/TagPublicView";

export default function Page({ params }: { params: { id: string } }) {
  return <TagPublicView id={params.id} />;
}
