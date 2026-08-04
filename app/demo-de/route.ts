import { handleDemoSignIn } from "@/lib/demo/signIn";

/** One hop from the German landing page CTA into the DE demo dashboard, no signup. */
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  return handleDemoSignIn(origin, "DEMO_DE_USER_EMAIL", "DEMO_DE_USER_PASSWORD", "demo-de");
}
