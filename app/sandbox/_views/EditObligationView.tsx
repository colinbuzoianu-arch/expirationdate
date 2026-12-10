"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ObligationForm } from "./ObligationForm";
import { useSandbox, can } from "@/lib/sandbox/store";

export function EditObligationView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const sb = useSandbox();
  const { t, s, base, href } = sb;

  const o = sb.obligation(id);
  const backHref = href(`/obligations/${id}`);

  if (!can(sb.state.role, "obligation.update")) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p className="alert-error">{s.viewerBlocked}</p>
        <Link href={backHref} className="btn btn-ghost">
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  if (!o) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p>{t("error.notFound")}</p>
        <Link href={href("/register")} className="btn btn-ghost">
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link href={backHref} className="dash-back">
        {t("detail.back")}
      </Link>
      <h2 style={{ fontSize: 23, margin: "16px 0" }}>{t("form.editTitle")}</h2>
      <ObligationForm
        submitLabel={t("form.submitSave")}
        cancelHref={backHref}
        defaults={{
          type: o.type,
          subjectType: o.subjectType,
          title: o.title,
          subjectLabel: o.subjectLabel,
          area: o.area ?? "",
          siteId: o.siteId ?? "",
          validFrom: o.validFrom ?? "",
          validUntil: o.validUntil,
          recurrence: o.recurrence ?? "",
          ownerId: o.ownerId ?? "",
          legalBasis: o.legalBasis ?? "",
        }}
        onSubmit={(input) => {
          sb.updateObligation(o.id, input);
          router.push(backHref);
        }}
      />
    </div>
  );
}
