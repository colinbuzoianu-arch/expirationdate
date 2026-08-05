// A minimal in-memory stand-in for the Prisma client, covering only the
// methods lib/data/* actually calls (findMany/findFirst/count/create/update
// /delete/upsert, plus a $transaction that really rolls back on throw).
// There's no live Postgres in this environment to test against — this lets
// tests/tenant-isolation.test.ts exercise the REAL filtering logic in
// lib/data/*.ts (the tenantId scoping, the NotFoundError-not-ForbiddenError
// behaviour) without a database. It is not a substitute for also running
// this suite against a real Supabase/Postgres instance once one exists.

type Row = Record<string, any>;
type Store = {
  tenant: Row[];
  user: Row[];
  membership: Row[];
  site: Row[];
  obligation: Row[];
  evidence: Row[];
  auditLog: Row[];
  generatedDocument: Row[];
};

function emptyStore(): Store {
  return {
    tenant: [],
    user: [],
    membership: [],
    site: [],
    obligation: [],
    evidence: [],
    auditLog: [],
    generatedDocument: [],
  };
}

let idCounter = 0;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${idCounter}`;
}

function matchValue(rowVal: unknown, cond: unknown): boolean {
  if (cond === null || typeof cond !== "object" || cond instanceof Date) {
    return rowVal instanceof Date && cond instanceof Date
      ? rowVal.getTime() === cond.getTime()
      : rowVal === cond;
  }
  const c = cond as Row;
  if ("in" in c) return Array.isArray(c.in) && c.in.includes(rowVal);
  if ("contains" in c) {
    const a = String(rowVal ?? "");
    const b = String(c.contains);
    return c.mode === "insensitive"
      ? a.toLowerCase().includes(b.toLowerCase())
      : a.includes(b);
  }
  // date range: { lt?, lte?, gte? }
  const rv = rowVal instanceof Date ? rowVal.getTime() : (rowVal as number);
  if ("lt" in c && !(rv < (c.lt as Date).getTime())) return false;
  if ("lte" in c && !(rv <= (c.lte as Date).getTime())) return false;
  if ("gte" in c && !(rv >= (c.gte as Date).getTime())) return false;
  return true;
}

function matches(row: Row, where: Row | undefined): boolean {
  if (!where) return true;
  return Object.entries(where).every(([key, cond]) => {
    if (key === "OR") return (cond as Row[]).some((sub) => matches(row, sub));
    return matchValue(row[key], cond);
  });
}

function sortRows(rows: Row[], orderBy: Row | undefined): Row[] {
  if (!orderBy) return rows;
  const [key, dir] = Object.entries(orderBy)[0] as [string, "asc" | "desc"];
  const sorted = [...rows].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    const cmp =
      av instanceof Date && bv instanceof Date
        ? av.getTime() - bv.getTime()
        : av < bv
        ? -1
        : av > bv
        ? 1
        : 0;
    return dir === "desc" ? -cmp : cmp;
  });
  return sorted;
}

function attachIncludes(row: Row, include: Row | undefined, store: Store): Row {
  if (!include) return row;
  const result = { ...row };
  if (include.site) result.site = store.site.find((s) => s.id === row.siteId) ?? null;
  if (include.owner) result.owner = store.user.find((u) => u.id === row.ownerId) ?? null;
  if (include.evidence) result.evidence = store.evidence.filter((e) => e.obligationId === row.id);
  if (include.tenant) result.tenant = store.tenant.find((t) => t.id === row.tenantId) ?? null;
  if (include.actor) result.actor = store.user.find((u) => u.id === row.actorId) ?? null;
  return result;
}

interface TableOps {
  findMany: (args?: Row) => Promise<Row[]>;
  findFirst: (args?: Row) => Promise<Row | null>;
  count: (args?: Row) => Promise<number>;
  create: (args: Row) => Promise<Row>;
  update: (args: Row) => Promise<Row>;
  delete: (args: Row) => Promise<Row>;
  upsert: (args: Row) => Promise<Row>;
}

interface FakeClient {
  tenant: TableOps;
  user: TableOps;
  membership: TableOps;
  site: TableOps;
  obligation: TableOps;
  evidence: TableOps;
  auditLog: TableOps;
  generatedDocument: TableOps;
  $transaction: <T>(fn: (tx: FakeClient) => Promise<T>) => Promise<T>;
}

function tableClient(name: keyof Store, store: Store): TableOps {
  return {
    findMany: async ({ where, orderBy, include }: Row = {}) => {
      const rows = sortRows(store[name].filter((r) => matches(r, where)), orderBy);
      return rows.map((r) => attachIncludes(r, include, store));
    },
    findFirst: async ({ where, include }: Row = {}) => {
      const row = store[name].find((r) => matches(r, where));
      return row ? attachIncludes(row, include, store) : null;
    },
    count: async ({ where }: Row = {}) => store[name].filter((r) => matches(r, where)).length,
    create: async ({ data }: Row) => {
      const row: Row = {
        id: data.id ?? nextId(name),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...data,
      };
      store[name].push(row);
      return row;
    },
    update: async ({ where, data }: Row) => {
      const row = store[name].find((r) => r.id === where.id);
      if (!row) throw new Error(`fakeDb: ${name} ${where.id} not found`);
      Object.assign(row, data, { updatedAt: new Date() });
      return row;
    },
    delete: async ({ where }: Row) => {
      const idx = store[name].findIndex((r) => r.id === where.id);
      if (idx === -1) throw new Error(`fakeDb: ${name} ${where.id} not found`);
      const [row] = store[name].splice(idx, 1);
      return row;
    },
    upsert: async ({ where, create, update }: Row) => {
      const row = store[name].find((r) => r.id === where.id);
      if (row) {
        Object.assign(row, update);
        return row;
      }
      const created: Row = { id: where.id, ...create };
      store[name].push(created);
      return created;
    },
  };
}

function buildClient(store: Store): FakeClient {
  return {
    tenant: tableClient("tenant", store),
    user: tableClient("user", store),
    membership: tableClient("membership", store),
    site: tableClient("site", store),
    obligation: tableClient("obligation", store),
    evidence: tableClient("evidence", store),
    auditLog: tableClient("auditLog", store),
    generatedDocument: tableClient("generatedDocument", store),
    $transaction: async <T>(fn: (tx: FakeClient) => Promise<T>): Promise<T> => {
      // Real rollback: run the callback against a deep copy, only committing
      // it back into the live store if the callback resolves.
      const clone: Store = JSON.parse(JSON.stringify(store), (key, value) => {
        if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) return new Date(value);
        return value;
      });
      const tx = buildClient(clone);
      const result = await fn(tx);
      for (const key of Object.keys(store) as (keyof Store)[]) {
        store[key].length = 0;
        store[key].push(...clone[key]);
      }
      return result;
    },
  };
}

export function createFakeDb() {
  const store = emptyStore();
  return { client: buildClient(store), store };
}
