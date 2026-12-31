import type { Metadata } from "next";
import { LoansView } from "@/components/loans/loans-view";
import { getLoansData } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Loans",
};

export default async function LoansPage() {
  const data = await getLoansData();

  return (
    <LoansView
      loans={data.loans}
      setupRequired={data.setupRequired}
      summary={data.summary}
      postedOnLoad={data.postedOnLoad}
    />
  );
}
