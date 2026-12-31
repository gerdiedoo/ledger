import type { Metadata } from "next";
import { TransactionsView } from "@/components/transactions/transactions-view";
import { getFilteredTransactions } from "@/lib/queries";
import { parseMonthParam } from "@/lib/utils";
import type { TransactionType } from "@/types/database";

export const metadata: Metadata = {
  title: "Transactions",
};

interface TransactionsPageProps {
  searchParams: Promise<{
    type?: string;
    category?: string;
    month?: string;
    q?: string;
  }>;
}

export default async function TransactionsPage({
  searchParams,
}: TransactionsPageProps) {
  const params = await searchParams;

  const type: TransactionType | "all" =
    params.type === "income" || params.type === "expense"
      ? params.type
      : "all";

  const category = params.category && params.category.trim().length > 0
    ? params.category
    : "all";

  const month =
    params.month === "all" ? "all" : parseMonthParam(params.month);

  const search = params.q?.trim() ?? "";

  const { transactions, userCategories, totals } =
    await getFilteredTransactions({
      type,
      category,
      month,
      search,
    });

  return (
    <TransactionsView
      transactions={transactions}
      userCategories={userCategories}
      totals={totals}
      filters={{ type, category, month, search }}
    />
  );
}
