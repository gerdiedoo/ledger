import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { getDashboardData } from "@/lib/queries";
import { parseMonthParam } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
};

interface DashboardPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const params = await searchParams;
  const yearMonth = parseMonthParam(params.month);
  const data = await getDashboardData(yearMonth);

  return (
    <DashboardView
      yearMonth={data.yearMonth}
      income={data.income}
      expenses={data.expenses}
      netBalance={data.netBalance}
      savingsRate={data.savingsRate}
      transactionCount={data.transactionCount}
      recentTransactions={data.recentTransactions}
      monthlyGoals={data.monthlyGoals}
      yearlyGoals={data.yearlyGoals}
      goalSummary={data.goalSummary}
      upcomingItems={data.upcomingItems}
      savingsSummary={data.savingsSummary}
    />
  );
}
