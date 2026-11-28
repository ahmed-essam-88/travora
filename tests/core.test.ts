import { describe, it, expect, beforeEach } from "vitest";
import { openDb } from "@/lib/db";
import { seedAll } from "@/lib/seed";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { createBooking, cancelBooking, refundEligible } from "@/lib/booking";
import { haversineKm } from "@/lib/geo";

function setup() {
  const d = openDb(":memory:");
  seedAll(d, { demo: true });
  const u = Number(d.prepare("INSERT INTO users(email,name,password_hash) VALUES ('a@x.com','A',?)").run(hashPassword("longpassword1")).lastInsertRowid);
  const u2 = Number(d.prepare("INSERT INTO users(email,name,password_hash) VALUES ('b@x.com','B',?)").run(hashPassword("longpassword2")).lastInsertRowid);
  const l = d.prepare("SELECT l.id FROM listings l WHERE status='published' LIMIT 1").get() as any;
  const date = (d.prepare("SELECT date FROM availability WHERE listing_id=? ORDER BY date LIMIT 1").get(l.id) as any).date;
  return { d, u, u2, listing: l.id as number, date: date as string };
}

describe("auth", () => {
  it("hashes passwords with bcrypt and verifies", () => {
    const h = hashPassword("correct horse"); expect(h).not.toContain("correct"); expect(verifyPassword("correct horse", h)).toBe(true); expect(verifyPassword("wrong", h)).toBe(false);
  });
});
describe("geo", () => {
  it("Cairo to Alexandria is roughly 180 km straight-line", () => { const km = haversineKm({ lat: 30.0444, lon: 31.2357 }, { lat: 31.2001, lon: 29.9187 }); expect(km).toBeGreaterThan(170); expect(km).toBeLessThan(190); });
});
describe("bookings", () => {
  let c: ReturnType<typeof setup>;
  beforeEach(() => { c = setup(); });
  it("creates a pending booking with a pending (never verified) payment", () => {
    const b = createBooking(c.d, { userId: c.u, listingId: c.listing, date: c.date, guests: 2, notes: "", method: "bank_transfer" });
    expect(b.status).toBe("pending");
    const p = c.d.prepare("SELECT status FROM payments WHERE booking_id=?").get(b.id) as any; expect(p.status).toBe("pending");
  });
  it("blocks overbooking (capacity 8)", () => {
    createBooking(c.d, { userId: c.u, listingId: c.listing, date: c.date, guests: 6, notes: "", method: "cash_on_arrival" });
    expect(() => createBooking(c.d, { userId: c.u2, listingId: c.listing, date: c.date, guests: 3, notes: "", method: "cash_on_arrival" })).toThrow(/availability/);
  });
  it("rejects past dates and dates without availability", () => {
    expect(() => createBooking(c.d, { userId: c.u, listingId: c.listing, date: "2000-01-01", guests: 1, notes: "", method: "cash_on_arrival" })).toThrow();
    expect(() => createBooking(c.d, { userId: c.u, listingId: c.listing, date: "2099-01-01", guests: 1, notes: "", method: "cash_on_arrival", today: "2000-01-01" })).toThrow(/availability/);
  });
  it("cancel restores capacity and closes unpaid payment", () => {
    const b = createBooking(c.d, { userId: c.u, listingId: c.listing, date: c.date, guests: 3, notes: "", method: "cash_on_arrival" });
    cancelBooking(c.d, b.id, c.u, "traveler");
    expect((c.d.prepare("SELECT capacity_remaining c FROM availability WHERE listing_id=? AND date=?").get(c.listing, c.date) as any).c).toBe(8);
    expect((c.d.prepare("SELECT status FROM payments WHERE booking_id=?").get(b.id) as any).status).toBe("failed");
  });
  it("another traveler cannot cancel someone else's booking", () => {
    const b = createBooking(c.d, { userId: c.u, listingId: c.listing, date: c.date, guests: 1, notes: "", method: "cash_on_arrival" });
    expect(() => cancelBooking(c.d, b.id, c.u2, "traveler")).toThrow();
  });
  it("refund eligibility follows the cancellation policy", () => {
    const now = new Date("2030-01-10T00:00:00Z");
    expect(refundEligible("free_24h", "2030-01-12", now)).toBe(true);
    expect(refundEligible("free_72h", "2030-01-12", now)).toBe(false);
    expect(refundEligible("non_refundable", "2030-06-01", now)).toBe(false);
  });
});
describe("schema", () => {
  it("seeds destinations, attractions and flags demo data", () => {
    const { d } = setup();
    expect((d.prepare("SELECT COUNT(*) c FROM destinations").get() as any).c).toBeGreaterThanOrEqual(10);
    expect((d.prepare("SELECT COUNT(*) c FROM listings WHERE is_demo=0").get() as any).c).toBe(0);
  });
});
