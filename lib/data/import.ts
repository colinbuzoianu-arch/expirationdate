import type { Ctx } from "@/lib/auth/ctx";
import { mutate } from "./index";
import type { CreateObligationInput } from "./obligations";

/**
 * The CSV/XLSX import confirm step: creates every valid mapped row in one
 * transaction, one audit row per created obligation. Same shape as
 * buildRegister (lib/data/setup.ts) — there's just no catalogue answers to
 * stamp on the tenant afterward, since these rows come from the tenant's
 * own spreadsheet, not the catalogue matcher.
 */
export async function bulkImportObligations(ctx: Ctx, inputs: CreateObligationInput[]) {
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
