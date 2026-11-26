"use server";

import {
  registerChampion,
  registerInterest,
  registerOrganisation,
  sendHelpMessage,
} from "@/server/services/programme";

/** Every public form returns this shape so one client component can drive them all. */
export type PublicFormResult = { ok: true; reference?: string } | { ok: false; error: string };

export async function registerOrganisationAction(input: unknown): Promise<PublicFormResult> {
  const res = await registerOrganisation(input);
  return res.ok ? { ok: true, reference: res.reference } : res;
}

export async function registerChampionAction(input: unknown): Promise<PublicFormResult> {
  const res = await registerChampion(input);
  return res.ok ? { ok: true, reference: res.code } : res;
}

export async function sendHelpMessageAction(input: unknown): Promise<PublicFormResult> {
  return sendHelpMessage(input);
}

export async function registerInterestAction(input: unknown): Promise<PublicFormResult> {
  return registerInterest(input);
}
