import { z } from "zod";

export const poojaRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  service: z.enum(["temple-pooja", "home-ceremony", "life-event", "other"]),
  preferredDate: z.string().date().refine((date) => new Date(`${date}T12:00:00Z`) >= new Date(new Date().toISOString().slice(0, 10)), "Date must not be in the past"),
  notes: z.string().trim().max(1500).optional().or(z.literal("")),
  locale: z.enum(["en", "ne"]),
  consent: z.literal(true),
  website: z.string().max(0).optional(),
});

export const donationSchema = z.object({
  amount: z.coerce.number().int().min(5).max(10000),
  frequency: z.enum(["once", "monthly"]),
  locale: z.enum(["en", "ne"]),
});
