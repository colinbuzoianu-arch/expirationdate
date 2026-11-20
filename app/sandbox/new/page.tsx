"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ObligationFormClient } from "../ObligationFormClient";
import { useSandbox, can } from "@/lib/sandbox/store";
import { t, SANDBOX_RO } from "@/lib/sandbox/t";

export default function SandboxNewObligationPage() {
  const router = useRouter();
  const sb = useSandbox();

  if (!can(sb.state.role, "obligation.create")) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p className="alert-error">{SANDBOX_RO.viewerBlocked}</p>
        <Link href="/sandbox" className="btn btn-ghost">
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link href="/sandbox" className="dash-back">
        {t("detail.back")}
      </Link>
      <h2 style={{ fontSize: 23, margin: "16px 0" }}>{t("form.newTitle")}</h2>
      <ObligationFormClient
        submitLabel={t("form.submitCreate")}
        cancelHref="/sandbox"
        onSubmit={(input) => {
          const id = sb.createObligation(input);
          router.push(`/sandbox/obligations/${id}`);
        }}
      />
    </div>
  );
}
