import { CheckSoon } from "@/components/landing/CheckSoon";
import { checkSoonMetadata } from "@/lib/landing/metadata";

export const metadata = checkSoonMetadata("ro");

export default function Page() {
  return <CheckSoon locale="ro" />;
}
