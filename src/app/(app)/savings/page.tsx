import type { Metadata } from "next";
import { SavingsView } from "@/components/savings/savings-view";
import { getSavingsData } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Savings",
};

export default async function SavingsPage() {
  const data = await getSavingsData();

  return (
    <SavingsView
      accounts={data.accounts}
      recentEntries={data.recentEntries}
      setupRequired={data.setupRequired}
      summary={data.summary}
      postedOnLoad={data.postedOnLoad}
    />
  );
}
