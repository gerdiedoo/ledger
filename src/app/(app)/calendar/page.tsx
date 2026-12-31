import type { Metadata } from "next";
import { CalendarView } from "@/components/calendar/calendar-view";
import { getCalendarData } from "@/lib/queries";
import { parseMonthParam } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Calendar",
};

interface CalendarPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function CalendarPage({
  searchParams,
}: CalendarPageProps) {
  const params = await searchParams;
  const yearMonth = parseMonthParam(params.month);
  const data = await getCalendarData(yearMonth);

  return (
    <CalendarView
      yearMonth={yearMonth}
      events={data.events}
      tasks={data.tasks}
      notes={data.notes}
      setupRequired={data.setupRequired}
    />
  );
}
