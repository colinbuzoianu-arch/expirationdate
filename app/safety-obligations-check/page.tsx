import { CheckPage } from "@/components/landing/check/CheckPage";
import { checkMetadata } from "@/lib/landing/metadata";

export const metadata = checkMetadata("en");

export default function Page() {
  return <CheckPage locale="en" />;
}
