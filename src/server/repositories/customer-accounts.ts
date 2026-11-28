import "server-only";
import { createAdminClient } from "./supabase-clients";

export type AccountRow = { id: string; email: string; fullName: string; passwordHash: string };

type Row = { id: string; email: string; full_name: string; password_hash: string };
const toAccount = (r: Row): AccountRow => ({ id: r.id, email: r.email, fullName: r.full_name, passwordHash: r.password_hash });

export const customerAccounts = {
  /** Returns the new id, or "email_taken" when that address already has an account. */
  async create(email: string, fullName: string, passwordHash: string): Promise<string | "email_taken"> {
    const { data, error } = await createAdminClient()
      .from("customer_accounts")
      .insert({ email, full_name: fullName, password_hash: passwordHash })
      .select("id")
      .single();
    if (error) {
      if (error.code === "23505") return "email_taken";
      throw new Error(`Could not create account: ${error.message}`);
    }
    return data.id;
  },

  async findByEmail(email: string): Promise<AccountRow | null> {
    const { data, error } = await createAdminClient()
      .from("customer_accounts")
      .select("id, email, full_name, password_hash")
      .eq("email", email) // callers pass the lower-cased address, the same form it is stored in
      .maybeSingle();
    if (error) throw new Error(`Could not read account: ${error.message}`);
    return data ? toAccount(data) : null;
  },

  async findById(id: string): Promise<AccountRow | null> {
    const { data, error } = await createAdminClient()
      .from("customer_accounts")
      .select("id, email, full_name, password_hash")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`Could not read account: ${error.message}`);
    return data ? toAccount(data) : null;
  },

  async setPassword(id: string, passwordHash: string): Promise<void> {
    const { error } = await createAdminClient().from("customer_accounts").update({ password_hash: passwordHash }).eq("id", id);
    if (error) throw new Error(`Could not update password: ${error.message}`);
  },

  async touchLogin(id: string): Promise<void> {
    await createAdminClient().from("customer_accounts").update({ last_login_at: new Date().toISOString() }).eq("id", id);
  },

  /** Links an application (by its public code) to an account. Safe to repeat. */
  async linkByCode(accountId: string, code: string): Promise<boolean> {
    const supabase = createAdminClient();
    const app = await supabase.from("applications").select("id").eq("code", code).maybeSingle();
    if (app.error || !app.data) return false;
    const { error } = await supabase
      .from("customer_account_applications")
      .upsert({ account_id: accountId, application_id: app.data.id }, { onConflict: "account_id,application_id", ignoreDuplicates: true });
    return !error;
  },

  /** True when an application with this code was made with this phone number. */
  async codeMatchesPhone(code: string, phone: string): Promise<boolean> {
    const { data, error } = await createAdminClient()
      .from("applications")
      .select("id, customers!inner(phone)")
      .eq("code", code)
      .eq("customers.phone", phone)
      .maybeSingle();
    return !error && Boolean(data);
  },

  /** Is this application code linked to this account? */
  async isLinked(accountId: string, code: string): Promise<boolean> {
    const { data, error } = await createAdminClient()
      .from("customer_account_applications")
      .select("application_id, applications!inner(code)")
      .eq("account_id", accountId)
      .eq("applications.code", code)
      .maybeSingle();
    return !error && Boolean(data);
  },

  /** For the admin overview: how many accounts exist and the newest ones, with how many applications each has. */
  async listForAdmin(limit: number): Promise<{ total: number; recent: AdminAccountRow[] }> {
    const supabase = createAdminClient();
    const { count } = await supabase.from("customer_accounts").select("id", { count: "exact", head: true });
    const { data, error } = await supabase
      .from("customer_accounts")
      .select("id, email, full_name, created_at, last_login_at, customer_account_applications(application_id)")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(`Could not list accounts: ${error.message}`);
    return {
      total: count ?? 0,
      recent: (data ?? []).map((r) => ({
        id: r.id,
        email: r.email,
        fullName: r.full_name,
        createdAt: r.created_at,
        lastLoginAt: r.last_login_at,
        applications: (r.customer_account_applications as unknown[]).length,
      })),
    };
  },
};

export type AdminAccountRow = {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  lastLoginAt: string | null;
  applications: number;
};
