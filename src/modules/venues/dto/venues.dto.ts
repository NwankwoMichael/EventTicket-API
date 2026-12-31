import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

extendZodWithOpenApi(z);

// --- Shared Parameter Schemas ---
export const venueIdParamSchema = z.object({
  id: z.uuid("Invalid venue ID format").openapi({
    description: "Venue UUID",
    example: "550e8400-e39b-41d4-a716-446655440000",
  }),
});

export const venueNestedParamSchema = z.object({
  venueId: z.uuid("Invalid venue ID format").openapi({
    description: "Venue UUID",
    example: "550e8400-e39b-41d4-a716-446655440000",
  }),
});

export const venueSectionParamSchema = z.object({
  venueId: z.uuid("Invalid venue ID format").openapi({
    description: "Venue UUID",
    example: "550e8400-e39b-41d4-a716-446655440000",
  }),
  sectionId: z.uuid("Invalid section ID format").openapi({
    description: "Venue Section UUID",
    example: "550e8400-e39b-41d4-a716-446655440000",
  }),
});

// --- Venue DTOs ---
export const createVenueSchema = z
  .object({
    name: z.string().trim().min(2).max(150).openapi({ example: "Grand Arena" }),
    address: z
      .string()
      .trim()
      .min(5)
      .max(255)
      .openapi({ example: "123 Stadium Way" }),
    city: z.string().trim().min(2).max(100).openapi({ example: "Lagos" }),
    capacity: z
      .number()
      .int()
      .positive()
      .max(500_000)
      .openapi({ example: 5000 }),
  })
  .openapi("CreateVenueRequest");

export const updateVenueSchema = z
  .object({
    name: z.string().trim().min(2).max(150).optional(),
    address: z.string().trim().min(5).max(255).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    capacity: z.number().int().positive().max(500_000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  })
  .openapi("UpdateVenueRequest");

export const listVenuesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  city: z.string().trim().min(1).optional(),
  search: z.string().trim().min(1).optional(),
});

// --- Section DTOs ---
export const createVenueSectionSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .openapi({ example: "VIP Lower Bowl" }),
  })
  .openapi("CreateVenueSectionRequest");

export const updateVenueSectionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .openapi({ example: "VIP Floor" })
    .openapi("UpdateVenueSectionRequest"),
});

// --- Bulk Seat DTOs ---
// Supports both explicit seat objects or ergonimic row + range generation
export const explicitSeatSchema = z.object({
  row: z.string().trim().min(1).max(20).openapi({ example: "A" }),
  number: z.string().trim().min(1).max(20).openapi({ example: "1" }),
});

const seatRangeGeneratorSchema = z
  .object({
    rows: z
      .array(z.string().trim().min(1).max(20))
      .min(1)
      .max(100)
      .openapi({ example: ["A", "B", "C"] }),
    startNumber: z.number().int().min(1).max(10_000).openapi({ example: 1 }),
    endNumber: z.number().int().min(1).max(10_000).openapi({ example: 20 }),
    prefix: z.string().trim().max(10).optional().openapi({ example: "" }),
  })
  .refine((data) => data.endNumber >= data.startNumber, {
    message: "endNumber must be greater than or equal to startNumber",
    path: ["endNunber"],
  });

export const bulkCreateSeatsSchema = z
  .object({
    seats: z.array(explicitSeatSchema).min(1).max(5000).optional(),
    generator: seatRangeGeneratorSchema.optional(),
  })
  .refine((data) => Boolean(data.seats) !== Boolean(data.generator), {
    message:
      "Provide either 'seats' array or 'generator' range configuration, not both",
  })
  .openapi("BulkCreateSeatsRequest");

export interface VenueSummaryDTO {
  id: string;
  organizerId: string;
  name: string;
  address: string;
  city: string;
  capacity: number;
  sectionsCount: number;
  eventsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedVenueDTO {
  venues: VenueSummaryDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface VenueDetailsDTO {
  id: string;
  organizerId: string;
  name: string;
  address: string;
  city: string;
  capacity: number;
  totalConfiguredSeats: number;
  eventsCount: number;
  sections: Array<{
    id: string;
    name: string;
    seatCount: number;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface SectionSummaryDTO {
  id: string;
  venueId: string;
  name: string;
  seatCount: number;
}

export interface BulkSeatsResultDTO {
  venueId: string;
  sectionId: string;
  createdCount: number;
  totalVenueSeats: number;
  remainingCapacity: number;
}

export interface PhysicalSeatingLayoutDTO {
  venueId: string;
  venueName: string;
  capacity: number;
  totalSeats: number;
  sections: Array<{
    id: string;
    name: string;
    seatCount: number;
    rows: Array<{
      row: string;
      seats: Array<{
        id: string;
        number: string;
      }>;
    }>;
  }>;
}

//   --- TypeScript types
export type CreateVenueInput = z.infer<typeof createVenueSchema>;
export type UpdateVenueInput = z.infer<typeof updateVenueSchema>;
export type ListVenuesQuery = z.infer<typeof listVenuesQuerySchema>;
export type CreateVenueSectionInput = z.infer<typeof createVenueSectionSchema>;
export type UpdateVenueSectionInput = z.infer<typeof updateVenueSectionSchema>;
export type BulkCreateSeatsInput = z.infer<typeof bulkCreateSeatsSchema>;
export type SeatCoordinate = { row: string; number: string };
