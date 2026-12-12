import { CheckPage } from "@/components/landing/check/CheckPage";
import { checkMetadata } from "@/lib/landing/metadata";

export const metadata = checkMetadata("ro");

export default function Page() {
  return <CheckPage locale="ro" />;
}
