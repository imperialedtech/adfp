import "server-only";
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

export interface ProgrammeRepository {
  listActiveEmployers(): Promise<Employer[]>;
  listCollectionPoints(): Promise<CollectionPoint[]>;
  isActiveEmployer(id: string): Promise<boolean>;
  addLead(lead: NewLead): Promise<void>;
}

export const supabaseProgrammeRepository: ProgrammeRepository = {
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
