/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The scaffold-convenience escape hatch is gone on purpose: the
  // no-restricted-imports rule in .eslintrc.json is what keeps lib/db.ts
  // from being imported outside lib/data/* and prisma/seed*.ts — it only
  // means anything if a violation actually breaks the build.
  eslint: { ignoreDuringBuilds: false },
};

export default nextConfig;
