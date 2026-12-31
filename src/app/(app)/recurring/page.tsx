import type { Metadata } from "next";
import { RecurringView } from "@/components/recurring/recurring-view";
import { getRecurringData } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Recurring",
};

interface RecurringPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function RecurringPage({ searchParams }: RecurringPageProps) {
  const params = await searchParams;
  const activeTab =
    params.tab === "income" || params.tab === "expense" ? params.tab : "all";
  const data = await getRecurringData();

  return (
    <RecurringView
      activeTab={activeTab}
      items={data.items}
      setupRequired={data.setupRequired}
      summary={data.summary}
      incomeBreakdown={data.incomeBreakdown}
      postedOnLoad={data.postedOnLoad}
    />
  );
}
