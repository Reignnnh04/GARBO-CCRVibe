/**
 * GARBO — Schedule Validation Schema
 */
import { z } from "zod";
import { DAYS_OF_WEEK, WASTE_CATEGORIES } from "@/types/app.types";

const timeString = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time (HH:MM)");

export const scheduleSchema = z
  .object({
    sitio_id: z
      .string()
      .uuid("Please select a valid Sitio")
      .min(1, "Sitio is required"),
    route_name: z
      .string()
      .min(2, "Route name must be at least 2 characters")
      .max(100, "Route name must be under 100 characters")
      .trim(),
    collection_days: z
      .array(z.enum(DAYS_OF_WEEK as [string, ...string[]]))
      .min(1, "Select at least one collection day"),
    frequency: z
      .string()
      .min(1, "Frequency is required")
      .default("Weekly"),
    pickup_time_start: timeString,
    pickup_time_end: timeString,
    waste_categories: z
      .array(z.enum(WASTE_CATEGORIES))
      .min(1, "Select at least one waste category"),
    is_active: z.boolean().default(true),
  })
  .refine(
    (data) => data.pickup_time_end > data.pickup_time_start,
    {
      message: "End time must be after start time",
      path: ["pickup_time_end"],
    }
  );

export type ScheduleSchema = z.infer<typeof scheduleSchema>;
