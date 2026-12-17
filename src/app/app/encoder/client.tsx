"use client";
import { useMemo } from "react";
import { CodeLookup, type EncoderApi } from "@/components/encoder/code-lookup";
import { encoderDetailAction, encoderSearchAction } from "./actions";

export function EncoderClient({ coverage, defaultDate }: { coverage: { from: string | null; to: string | null }; defaultDate: string }) {
  const api = useMemo<EncoderApi>(() => ({ search: encoderSearchAction, detail: encoderDetailAction }), []);
  return <CodeLookup api={api} coverage={coverage} defaultDate={defaultDate} />;
}
