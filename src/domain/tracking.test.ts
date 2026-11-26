import { describe, expect, it } from "vitest";
import { customerTimeline, sampleSchedule } from "./tracking";

const states = (status: Parameters<typeof customerTimeline>[0], d: "delivery" | "collection" = "delivery") =>
  customerTimeline(status, d).map((s) => s.state);

describe("customerTimeline", () => {
  it("marks the current step and everything before it", () => {
    expect(states("with_lotus")).toEqual(["now", "todo", "todo", "todo", "todo", "todo"]);
    expect(states("device_setup")).toEqual(["done", "done", "now", "todo", "todo", "todo"]);
    expect(states("out_for_delivery")).toEqual(["done", "done", "done", "done", "now", "todo"]);
  });

  it("treats delivered as fully complete", () => {
    expect(states("delivered")).toEqual(["done", "done", "done", "done", "done", "done"]);
  });

  it("words the handover step for delivery and collection", () => {
    expect(customerTimeline("sim_active", "delivery")[4].title).toBe("Out for delivery");
    expect(customerTimeline("sim_active", "collection")[4].title).toBe("Ready for collection");
    expect(customerTimeline("delivered", "collection")[5].title).toBe("Collected");
  });

  it("shows a declined application as a short, honest path", () => {
    const t = customerTimeline("declined", "delivery");
    expect(t.map((s) => s.key)).toEqual(["with_lotus", "declined"]);
    expect(t[1].state).toBe("now");
  });
});

describe("sampleSchedule", () => {
  it("makes one equal payment per month, starting a month after the start date", () => {
    const s = sampleSchedule("2026-11-26", 3, 16981);
    expect(s.map((i) => i.dueDate)).toEqual(["2026-12-26", "2027-01-26", "2027-02-26"]);
    expect(s.every((i) => i.amountNaira === 16981)).toBe(true);
    expect(s.map((i) => i.number)).toEqual([1, 2, 3]);
  });

  it("clamps to the last day of shorter months", () => {
    const s = sampleSchedule("2026-01-31", 3, 1000);
    expect(s.map((i) => i.dueDate)).toEqual(["2026-02-28", "2026-03-31", "2026-04-30"]);
  });

  it("rolls across years", () => {
    expect(sampleSchedule("2026-12-15", 2, 1)[1].dueDate).toBe("2027-02-15");
    expect(sampleSchedule("2026-11-26", 24, 1).at(-1)?.dueDate).toBe("2028-11-26");
  });
});
