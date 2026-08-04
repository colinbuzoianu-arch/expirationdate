import { handleDemoSignIn } from "@/lib/demo/signIn";

/** One hop from the landing page CTA into the RO demo dashboard, no signup. */
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  return handleDemoSignIn(origin, "DEMO_USER_EMAIL", "DEMO_USER_PASSWORD", "demo");
}
