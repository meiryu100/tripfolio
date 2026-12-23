import { StatsDashboard } from "@/features/admin/stats-dashboard";
import { requireAdmin } from "@/server/auth/admin";
import { getAdminStats } from "@/server/services/admin-stats";
import { getCampaignFunnel } from "@/server/services/campaign-steps";

export default async function AdminStatsPage() {
  await requireAdmin();
  const [stats, campaign] = await Promise.all([getAdminStats(), getCampaignFunnel()]);
  return <StatsDashboard stats={stats} campaign={campaign} generatedAt={new Date().toISOString()} />;
}
