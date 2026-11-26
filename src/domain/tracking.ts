import type { ApplicationStatus } from "./status";

/**
 * What the customer sees: the staff workflow rewritten as plain steps. Staff statuses stay in
 * ./status.ts; this file only decides wording and which step is done, current or still to come.
 */

export type StepState = "done" | "now" | "todo";
export type TimelineStep = { key: string; title: string; detail: string; state: StepState };

// Position of each status on the customer's path (0 = submitted, with LOTUS).
const ORDER: ApplicationStatus[] = ["with_lotus", "approved", "device_setup", "sim_active", "out_for_delivery", "delivered"];

export function customerTimeline(status: ApplicationStatus, delivery: "delivery" | "collection"): TimelineStep[] {
  const handover = delivery === "delivery" ? "Out for delivery" : "Ready for collection";
  const steps = [
    { key: "with_lotus", title: "Application received", detail: "LOTUS Bank is reviewing your application." },
    { key: "approved", title: "Application approved", detail: "LOTUS Bank approved your financing." },
    { key: "device_setup", title: "Device set up by IET", detail: "Windows, updates and your apps installed. Warranty registered." },
    { key: "sim_active", title: "T2 SIM activated", detail: "Your SIM and data bundle are active and inside the device." },
    {
      key: "out_for_delivery",
      title: handover,
      detail:
        delivery === "delivery"
          ? "Our rider will call you before arriving."
          : "Bring a valid ID and your application code to your chosen collection point.",
    },
    {
      key: "delivered",
      title: delivery === "delivery" ? "Delivered" : "Collected",
      detail: "Enjoy your device. Support is one message away.",
    },
  ];

  if (status === "declined") {
    return [
      { ...steps[0], state: "done" },
      {
        key: "declined",
        title: "Application not approved",
        detail: "LOTUS Bank was not able to approve this application. Contact support if you would like to talk it through.",
        state: "now",
      },
    ];
  }

  const at = ORDER.indexOf(status);
  return steps.map((s, i) => ({
    ...s,
    // The final step is complete as soon as it is reached, not "in progress".
    state: i < at || (i === at && status === "delivered") ? "done" : i === at ? "now" : "todo",
  }));
}

export type Installment = { number: number; dueDate: string; amountNaira: number };

/**
 * ILLUSTRATIVE schedule until LOTUS supplies real repayment data (partner items L5 to L7):
 * equal monthly payments, the first one month after `start`, on the same day of the month
 * (clamped to the month's last day). Dates are ISO yyyy-mm-dd, calendar arithmetic only.
 */
export function sampleSchedule(start: string, months: number, monthlyNaira: number): Installment[] {
  const [y, m, d] = start.split("-").map(Number);
  return Array.from({ length: months }, (_, i) => {
    const monthIndex = m - 1 + (i + 1);
    const year = y + Math.floor(monthIndex / 12);
    const month = monthIndex % 12;
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const day = Math.min(d, lastDay);
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return { number: i + 1, dueDate: iso, amountNaira: monthlyNaira };
  });
}
