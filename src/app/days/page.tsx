import { redirect } from "next/navigation";
import { connection } from "next/server";
import { toDateKey } from "@/lib/time";

export default async function DaysPage() {
  await connection();
  redirect(`/days/${toDateKey(Date.now())}`);
}
