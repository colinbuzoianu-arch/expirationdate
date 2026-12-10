"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ObligationForm } from "./ObligationForm";
import { useSandbox, can } from "@/lib/sandbox/store";

export function NewObligationView() {
  const router = useRouter();
  const sb = useSandbox();
  const { t, s, base, href } = sb;

  if (!can(sb.state.role, "obligation.create")) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p className="alert-error">{s.viewerBlocked}</p>
        <Link href={href("/register")} className="btn btn-ghost">
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link href={href("/register")} className="dash-back">
        {t("detail.back")}
      </Link>
      <h2 style={{ fontSize: 23, margin: "16px 0" }}>{t("form.newTitle")}</h2>
      <ObligationForm
        submitLabel={t("form.submitCreate")}
        cancelHref={href("/register")}
        onSubmit={(input) => {
          const id = sb.createObligation(input);
          router.push(href(`/obligations/${id}`));
        }}
      />
    </div>
  );
}
