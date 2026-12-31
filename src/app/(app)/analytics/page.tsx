import type { Metadata } from "next";
import { AnalyticsView } from "@/components/analytics/analytics-view";
import { getAnalyticsData } from "@/lib/queries";
import { parseYearParam } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Analytics",
};

interface AnalyticsPageProps {
  searchParams: Promise<{ year?: string }>;
}

export default async function AnalyticsPage({
  searchParams,
}: AnalyticsPageProps) {
  const params = await searchParams;
  const year = parseYearParam(params.year);
  const data = await getAnalyticsData(year);

  return (
    <AnalyticsView
      year={data.year}
      totalIncome={data.totalIncome}
      totalExpenses={data.totalExpenses}
      totalNet={data.totalNet}
      averageSavingsRate={data.averageSavingsRate}
      transactionCount={data.transactionCount}
      monthlyCashflow={data.monthlyCashflow}
      expenseBreakdown={data.expenseBreakdown}
      goalOverview={data.goalOverview}
    />
  );
}
