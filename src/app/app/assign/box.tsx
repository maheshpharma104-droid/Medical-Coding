"use client";
import { useRouter } from "next/navigation";
import { AssignForm } from "./form";
import { assignAction } from "./actions";

/** The app's Assign form: server action plus a page refresh afterwards. */
export function AssignBox(props: Omit<Parameters<typeof AssignForm>[0], "assign" | "onAssigned">) {
  const router = useRouter();
  return <AssignForm {...props} assign={assignAction} onAssigned={() => router.refresh()} />;
}
