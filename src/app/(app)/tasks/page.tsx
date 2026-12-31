import type { Metadata } from "next";
import { TasksView } from "@/components/tasks/tasks-view";
import { getTasksData } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Tasks",
};

export default async function TasksPage() {
  const data = await getTasksData();

  return <TasksView tasks={data.tasks} setupRequired={data.setupRequired} />;
}
