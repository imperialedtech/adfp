"use server";

import { joinWaitlist, type WaitlistResult } from "@/server/services/programme";

export async function joinWaitlistAction(input: { name: string; phone: string; state: string }): Promise<WaitlistResult> {
  return joinWaitlist(input);
}
