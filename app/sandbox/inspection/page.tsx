// Thin wrapper: the screen itself is shared by all three sandboxes and
// reads its language from the provider in this segment's layout.
import { InspectionView } from "@/app/sandbox/_views/InspectionView";

export default function Page() {
  return <InspectionView />;
}
