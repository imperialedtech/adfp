"use server";

import { submitApplication, type SubmitResult } from "@/server/services/applications";

export async function submitApplicationAction(input: unknown): Promise<SubmitResult> {
  return submitApplication(input);
}
