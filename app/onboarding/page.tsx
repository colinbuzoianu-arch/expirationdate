import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { requireUser } from "@/lib/auth/session";
import { createTenantAndMembership } from "@/lib/data/tenants";
import { TENANT_COOKIE } from "@/lib/auth/ctx";

// Per-user, session-dependent — never a candidate for static prerendering.
export const dynamic = "force-dynamic";

const COUNTRIES = ["RO", "DE", "AT", "CH"] as const;
const TENANT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function slugify(name: string): string {
  const base =
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(new RegExp("[\\u0300-\\u036f]", "g"), "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 48) || "tenant";
  // A random suffix sidesteps a slug-collision lookup during onboarding,
  // which by definition runs before the caller has a Ctx to query through.
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base}-${suffix}`;
}

export default async function OnboardingPage() {
  await requireUser(); // authenticated, but has no tenant yet — that's why we're here

  async function createTenant(formData: FormData) {
    "use server";

    const user = await requireUser();
    const name = String(formData.get("name") ?? "").trim();
    const country = String(formData.get("country") ?? "RO");
    const siteName = String(formData.get("siteName") ?? "").trim();

    if (!name || !siteName) {
      throw new Error("Company name and first site name are required.");
    }

    const { tenantId } = await createTenantAndMembership(user.id, {
      name,
      slug: slugify(name),
      country,
      siteName,
    });

    cookies().set(TENANT_COOKIE, tenantId, {
      path: "/",
      maxAge: TENANT_COOKIE_MAX_AGE,
      sameSite: "lax",
    });

    redirect("/dashboard");
  }

  return (
    <div className="dash" style={{ minHeight: "100vh", display: "flex", alignItems: "center" }}>
      <div className="wrap" style={{ maxWidth: 480 }}>
        <h1 className="dash-title" style={{ marginBottom: 8 }}>
          Set up your organisation
        </h1>
        <p className="mono" style={{ color: "var(--muted)", marginBottom: 20 }}>
          One tenant, one first site — you can add more once you&apos;re in.
        </p>
        <form
          action={createTenant}
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
        >
          <input name="name" required placeholder="Company name" aria-label="Company name" />
          <select name="country" defaultValue="RO" aria-label="Country">
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            name="siteName"
            required
            placeholder="First site name"
            aria-label="First site name"
          />
          <button className="btn" type="submit">
            Create organisation
          </button>
        </form>
      </div>
    </div>
  );
}
