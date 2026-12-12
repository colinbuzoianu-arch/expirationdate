import { Landing } from "@/components/landing/Landing";
import { landingMetadata } from "@/lib/landing/metadata";

export const metadata = landingMetadata("ro");

export default function Page() {
  return <Landing locale="ro" />;
}
