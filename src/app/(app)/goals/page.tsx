import type { Metadata } from "next";
import { GoalsView } from "@/components/goals/goals-view";
import { getGoalsData } from "@/lib/queries";
import { parseMonthParam, parseYearParam } from "@/lib/utils";
import type { GoalPeriod } from "@/types/database";

export const metadata: Metadata = {
  title: "Goals",
};

interface GoalsPageProps {
  searchParams: Promise<{
    period?: string;
    month?: string;
    year?: string;
  }>;
}

export default async function GoalsPage({ searchParams }: GoalsPageProps) {
  const params = await searchParams;
  const activePeriod: GoalPeriod =
    params.period === "yearly" ? "yearly" : "monthly";
  const yearMonth = parseMonthParam(params.month);
  const year = parseYearParam(params.year ?? yearMonth.slice(0, 4));

  const data = await getGoalsData(yearMonth, year);

  return (
    <GoalsView
      activePeriod={activePeriod}
      yearMonth={yearMonth}
      year={year}
      monthlyGoals={data.monthlyGoals}
      yearlyGoals={data.yearlyGoals}
      monthlySummary={data.monthlySummary}
      yearlySummary={data.yearlySummary}
    />
  );
}
