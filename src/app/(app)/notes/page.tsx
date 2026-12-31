import type { Metadata } from "next";
import { NotesView } from "@/components/notes/notes-view";
import { getNotesData } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Notes",
};

export default async function NotesPage() {
  const data = await getNotesData();

  return <NotesView notes={data.notes} setupRequired={data.setupRequired} />;
}
