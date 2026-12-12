import { Landing } from "@/components/landing/Landing";
import { landingMetadata } from "@/lib/landing/metadata";

export const metadata = landingMetadata("en");

export default function Page() {
  return <Landing locale="en" />;
}
