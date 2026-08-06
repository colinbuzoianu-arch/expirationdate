/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The scaffold-convenience escape hatch is gone on purpose: the
  // no-restricted-imports rule in .eslintrc.json is what keeps lib/db.ts
  // from being imported outside lib/data/* and prisma/seed*.ts — it only
  // means anything if a violation actually breaks the build.
  eslint: { ignoreDuringBuilds: false },
  experimental: {
    // Default Server Action body limit is 1 MB — too small for the CSV/XLSX
    // import upload, which allows files up to 5 MB (lib/import/parse.ts).
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
