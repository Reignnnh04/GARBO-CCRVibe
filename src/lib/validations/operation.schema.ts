/**
 * GARBO — Operation Validation Schema
 */
import { z } from "zod";
import { OPERATION_STATUSES } from "@/types/app.types";

const statusEnum = z.enum(OPERATION_STATUSES, {
  required_error: "Status is required",
});

export const updateOperationSchema = z.object({
  status: statusEnum,
  fuel_consumed_l: z
    .number({ invalid_type_error: "Enter a valid number" })
    .min(0, "Fuel cannot be negative")
    .max(10_000, "Fuel value seems too high")
    .nullable()
    .optional(),
  waste_volume_kg: z
    .number({ invalid_type_error: "Enter a valid number" })
    .min(0, "Waste volume cannot be negative")
    .max(100_000, "Waste volume seems too high")
    .nullable()
    .optional(),
  notes: z
    .string()
    .max(500, "Notes must be under 500 characters")
    .nullable()
    .optional(),
});

export const upsertOperationSchema = z.object({
  schedule_id:    z.string().uuid("Invalid schedule"),
  sitio_id:       z.string().uuid("Invalid sitio"),
  operation_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  status:         statusEnum,
  notes: z
    .string()
    .max(500, "Notes must be under 500 characters")
    .nullable()
    .optional(),
});

export type UpdateOperationSchema = z.infer<typeof updateOperationSchema>;
export type UpsertOperationSchema = z.infer<typeof upsertOperationSchema>;
