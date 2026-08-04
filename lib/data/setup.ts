import type { Ctx } from "@/lib/auth/ctx";
import type { IntakeAnswers } from "@/lib/catalogue/types";
import { mutate } from "./index";
import type { CreateObligationInput } from "./obligations";

/**
 * The confirm step of the register builder: creates every checked proposal
 * and stamps the tenant's intakeAnswers, in one transaction, with one audit
 * row per created obligation. Never touches an LLM or generates a legal
 * reference — the inputs here are already fully resolved by
 * lib/catalogue/matcher.ts before this is ever called.
 */
export async function buildRegister(
  ctx: Ctx,
  answers: IntakeAnswers,
  inputs: CreateObligationInput[]
) {
  return mutate(
    ctx,
    "obligation.create",
    async (tx) => {
      const created = [];
      for (const input of inputs) {
        created.push(
          await tx.obligation.create({
            data: { ...input, tenantId: ctx.tenantId },
          })
        );
      }
      await tx.tenant.update({
        where: { id: ctx.tenantId },
        data: { intakeAnswers: answers as object },
      });
      return created;
    },
    (createdRows) =>
      createdRows.map((row) => ({
        action: "obligation.created",
        entity: "Obligation",
        entityId: row.id,
        after: row,
      }))
  );
}
