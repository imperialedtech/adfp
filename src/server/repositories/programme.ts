import "server-only";
import { randomInt } from "node:crypto";
import { makeReference } from "@/domain/programme";
import { createAdminClient, createPublicClient } from "./supabase-clients";

export type Employer = { id: string; name: string };
export type CollectionPoint = { id: string; kind: "t2_shop" | "lotus_branch" | "iet_hub"; name: string; state: string };
export type NewLead = {
  kind: "support" | "quote" | "device_interest" | "waitlist";
  name?: string;
  phone?: string;
  email?: string;
  message?: string;
  deviceId?: string;
};

export type NewOrganisation = {
  name: string;
  type: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  size: string;
  route: string;
};
export type NewChampion = { fullName: string; phone: string; organisationName: string; state: string; reach: string };
export type ReferralTarget = { organisationId: string | null; championId: string | null };

export interface ProgrammeRepository {
  addOrganisation(org: NewOrganisation): Promise<string>;
  addChampion(champion: NewChampion): Promise<string>;
  resolveReferralCode(code: string): Promise<ReferralTarget | null>;
  listActiveEmployers(): Promise<Employer[]>;
  listCollectionPoints(): Promise<CollectionPoint[]>;
  isActiveEmployer(id: string): Promise<boolean>;
  addLead(lead: NewLead): Promise<void>;
}

/** Inserts with a fresh random reference, retrying on the (very unlikely) clash with an existing one. */
async function insertWithReference(
  prefix: string,
  insert: (reference: string) => PromiseLike<{ error: { code?: string; message: string } | null }>,
): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = makeReference(prefix, 5, randomInt);
    const { error } = await insert(reference);
    if (!error) return reference;
    if (error.code !== "23505") throw new Error(error.message);
  }
  throw new Error("Could not generate a unique reference");
}

export const supabaseProgrammeRepository: ProgrammeRepository = {
  async addOrganisation(org) {
    return insertWithReference("ORG", (reference) =>
      createAdminClient().from("organisations").insert({
        reference,
        name: org.name,
        org_type: org.type,
        contact_name: org.contactName,
        contact_phone: org.contactPhone,
        contact_email: org.contactEmail,
        size_band: org.size,
        repayment_route: org.route,
        status: "pending",
      }),
    );
  },

  async addChampion(c) {
    return insertWithReference("CH", (code) =>
      createAdminClient().from("champions").insert({
        code,
        full_name: c.fullName,
        phone: c.phone,
        organisation_name: c.organisationName,
        state: c.state,
        reach: c.reach,
        active: false,
      }),
    );
  },

  async resolveReferralCode(rawCode) {
    const code = rawCode.trim().toUpperCase();
    const admin = createAdminClient();
    const org = await admin
      .from("organisation_codes")
      .select("organisation_id, organisations!inner(status)")
      .eq("code", code)
      .eq("active", true)
      .eq("organisations.status", "active")
      .maybeSingle();
    if (org.error) throw new Error(`Could not check code: ${org.error.message}`);
    if (org.data) return { organisationId: org.data.organisation_id, championId: null };

    const champion = await admin.from("champions").select("id").eq("code", code).eq("active", true).maybeSingle();
    if (champion.error) throw new Error(`Could not check code: ${champion.error.message}`);
    return champion.data ? { organisationId: null, championId: champion.data.id } : null;
  },

  async listActiveEmployers() {
    // Organisations are not public data: only names of active ones are exposed, via the server.
    const { data, error } = await createAdminClient()
      .from("organisations")
      .select("id, name")
      .eq("status", "active")
      .order("name");
    if (error) throw new Error(`Could not load employers: ${error.message}`);
    return data;
  },

  async listCollectionPoints() {
    const { data, error } = await createPublicClient()
      .from("locations")
      .select("id, kind, name, state")
      .order("name")
      .overrideTypes<CollectionPoint[], { merge: false }>();
    if (error) throw new Error(`Could not load locations: ${error.message}`);
    return data;
  },

  async isActiveEmployer(id) {
    const { data, error } = await createAdminClient()
      .from("organisations")
      .select("id")
      .eq("id", id)
      .eq("status", "active")
      .maybeSingle();
    if (error) throw new Error(`Could not check employer: ${error.message}`);
    return data !== null;
  },

  async addLead(lead) {
    const { error } = await createAdminClient().from("leads").insert({
      kind: lead.kind,
      name: lead.name ?? null,
      phone: lead.phone ?? null,
      email: lead.email ?? null,
      message: lead.message ?? null,
      device_id: lead.deviceId ?? null,
    });
    if (error) throw new Error(`Could not save lead: ${error.message}`);
  },
};
