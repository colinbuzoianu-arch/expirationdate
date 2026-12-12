import { CheckSoon } from "@/components/landing/CheckSoon";
import { checkSoonMetadata } from "@/lib/landing/metadata";

export const metadata = checkSoonMetadata("en");

export default function Page() {
  return <CheckSoon locale="en" />;
}
