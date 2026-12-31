import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
  venueIdParamSchema,
  venueNestedParamSchema,
  venueSectionParamSchema,
  createVenueSchema,
  updateVenueSchema,
  listVenuesQuerySchema,
  createVenueSectionSchema,
  updateVenueSectionSchema,
  bulkCreateSeatsSchema,
} from "../dto/venues.dto.js";

export function registerVenuesDocs(registry: OpenAPIRegistry): void {
  const genericSuccess = z.object({
    success: z.literal(true),
    data: z.record(z.string(), z.unknown()),
  });

  registry.registerPath({
    method: "post",
    path: "/eventticket/v1/venues",
    tags: ["Venues"],
    summary: "Create a new venue (Organizer/Admin)",
    security: [{ bearerAuth: [] }],
    request: {
      body: {
        content: {
          "application/json": { schema: createVenueSchema },
        },
      },
    },
    responses: {
      201: {
        description: "Venue created",
        content: { "application/json": { schema: genericSuccess } },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/evnetticket/v1/venues",
    tags: ["Venues"],
    summary: "List venues with pagination and search",
    request: {
      query: listVenuesQuerySchema,
    },
    responses: {
      200: {
        description: "Paginated list of venues",
        content: { "application/json": { schema: genericSuccess } },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/eventticket/v1/venues/me",
    tags: ["Venues"],
    summary: "List venues owned by the authenticated organizer",
    security: [{ bearerAuth: [] }],
    responses: {
      200: {
        description: "Owned venues",
        content: { "application/json": { schema: genericSuccess } },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/eventticket/v1/venues/{id}",
    tags: ["Venues"],
    summary: "Get venue details with sections and seat counts",
    request: {
      params: venueIdParamSchema,
    },
    responses: {
      200: {
        description: "Venue details",
        content: { "application/json": { schema: genericSuccess } },
      },
    },
  });

  registry.registerPath({
    method: "patch",
    path: "/eventticket/v1/venues/{id}",
    tags: ["Venues"],
    summary: "Update venue details (Owner/Admin)",
    security: [{ bearerAuth: [] }],
    request: {
      params: venueIdParamSchema,
      body: {
        content: {
          "application/json": { schema: updateVenueSchema },
        },
      },
    },
    responses: {
      200: {
        description: "Venue updated",
        content: { "application/json": { schema: genericSuccess } },
      },
    },
  });

  registry.registerPath({
    method: "delete",
    path: "/eventticket/v1/venues/{id}",
    tags: ["Venues"],
    summary: "Delete venue if no events are associated (Owner/Admin)",
    security: [{ bearerAuth: [] }],
    request: {
      params: venueIdParamSchema,
    },
    responses: {
      200: {
        description: "Venue deleted",
        content: { "application/json": { schema: genericSuccess } },
      },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/eventticket/v1/venues/{venueId}/sections",
    tags: ["Venues"],
    summary: "Create a seating section within a venue (Owner/Admin)",
    security: [{ bearerAuth: [] }],
    request: {
      params: venueNestedParamSchema,
      body: {
        content: {
          "application/json": { schema: createVenueSectionSchema },
        },
      },
    },
    responses: {
      201: {
        description: "Section created",
        content: { "application/json": { schema: genericSuccess } },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/eventticket/v1/venues/{venueId}/sections",
    tags: ["Venues"],
    summary: "List all sections for a venue",
    request: {
      params: venueNestedParamSchema,
    },
    responses: {
      200: {
        description: "List of venue sections",
        content: { "application/json": { schema: genericSuccess } },
      },
    },
  });

  registry.registerPath({
    method: "patch",
    path: "/eventticket/v1/venues/{venueId}/sections/{sectionId}",
    tags: ["Venues"],
    summary: "Rename a venue section (Owner/Admin)",
    security: [{ bearerAuth: [] }],
    request: {
      params: venueSectionParamSchema,
      body: {
        content: {
          "application/json": { schema: updateVenueSectionSchema },
        },
      },
    },
    responses: {
      200: {
        description: "Section updated",
        content: { "application/json": { schema: genericSuccess } },
      },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/eventticket/v1/venues/{venueId}/sections/{sectionId}/seats",
    tags: ["Venues"],
    summary: "Bulk create physical seats in a section (Owner/Admin)",
    security: [{ bearerAuth: [] }],
    request: {
      params: venueSectionParamSchema,
      body: {
        content: {
          "application/json": { schema: bulkCreateSeatsSchema },
        },
      },
    },
    responses: {
      201: {
        description: "Seats created",
        content: { "application/json": { schema: genericSuccess } },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/eventticket/v1/venues/{venueId}/seats",
    tags: ["Venues"],
    summary: "Get physical seating layout grouped by section and row",
    request: {
      params: venueNestedParamSchema,
    },
    responses: {
      200: {
        description: "Physical seating layout",
        content: { "application/json": { schema: genericSuccess } },
      },
    },
  });
}
