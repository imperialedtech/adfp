/**
 * Partner adapters. Each partner sits behind one interface with a mock now and a live
 * implementation added when the partner answers (docs/ADFP-Partner-Information-Request.docx).
 * Switch per adapter with the ADAPTER_* environment variables ("mock" or "live").
 */

export type AdapterMode = "mock" | "live";

export function adapterMode(name: "LOTUS" | "T2" | "SMS"): AdapterMode {
  return process.env[`ADAPTER_${name}`] === "live" ? "live" : "mock";
}

/** LOTUS Bank: credit decisions and repayment data. Blocked on items L1 to L10. */
export interface LotusAdapter {
  submitApplication(input: { applicationCode: string; customerRef: string; monthlyNaira: number; months: number }): Promise<{ reference: string }>;
}

/** T2 Mobile: SIM activation. Blocked on items T1 to T3. */
export interface T2Adapter {
  requestSimActivation(input: { applicationCode: string }): Promise<{ reference: string }>;
}

/** SMS provider: one-time codes and status messages. Blocked on item T4. */
export interface SmsAdapter {
  send(input: { to: string; message: string }): Promise<void>;
}

// Mock implementations: the partner portal acts as the simulator, so these only acknowledge.
export const mockLotus: LotusAdapter = {
  async submitApplication({ applicationCode }) {
    return { reference: `MOCK-LOTUS-${applicationCode}` };
  },
};

export const mockT2: T2Adapter = {
  async requestSimActivation({ applicationCode }) {
    return { reference: `MOCK-T2-${applicationCode}` };
  },
};

export const mockSms: SmsAdapter = {
  async send({ to, message }) {
    console.info(`[mock sms] to=${to} message=${message}`);
  },
};
