import { Router } from "express";
import { UserRole } from "../../../generated/prisma/enums.js";
import {
  protectRoute,
  restrictTo,
} from "../../../shared/middleware/auth.middleware.js";
import {
  validateBody,
  validateParam,
  validateQueries,
} from "../../../shared/middleware/validate.js";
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
import * as venuesController from "../controllers/venues.controller.js";

const venuesRouter = Router();

// Public discovery
venuesRouter.get(
  "/",
  validateQueries(listVenuesQuerySchema),
  venuesController.listVenues,
);

// Authenticated orgainizer owned venues (Must come before /:id)
venuesRouter.get(
  "/me",
  protectRoute,
  restrictTo(UserRole.ORGANIZER, UserRole.ADMIN),
  venuesController.listMyVenues,
);

// Venue creation
venuesRouter.post(
  "/",
  protectRoute,
  restrictTo(UserRole.ORGANIZER, UserRole.ADMIN),
  validateBody(createVenueSchema),
  venuesController.createVenue,
);

// Single venue operations
venuesRouter.get(
  "/:id",
  validateParam(venueIdParamSchema),
  venuesController.getVenueDetails,
);

venuesRouter.patch(
  "/:id",
  protectRoute,
  restrictTo(UserRole.ORGANIZER, UserRole.ADMIN),
  validateParam(venueIdParamSchema),
  validateBody(updateVenueSchema),
  venuesController.updateVenue,
);

venuesRouter.delete(
  "/:id",
  protectRoute,
  restrictTo(UserRole.ORGANIZER, UserRole.ADMIN),
  validateParam(venueIdParamSchema),
  venuesController.deleteVenue,
);

// Venue sections
venuesRouter.post(
  "/:venueId/sections",
  protectRoute,
  restrictTo(UserRole.ORGANIZER, UserRole.ADMIN),
  validateParam(venueNestedParamSchema),
  validateBody(createVenueSectionSchema),
  venuesController.createSection,
);

venuesRouter.get(
  "/:venueId/sections",
  validateParam(venueNestedParamSchema),
  venuesController.listSections,
);

venuesRouter.patch(
  "/:venueId/sections/:sectionId",
  protectRoute,
  restrictTo(UserRole.ORGANIZER, UserRole.ADMIN),
  validateParam(venueSectionParamSchema),
  validateBody(updateVenueSectionSchema),
  venuesController.updateSection,
);

// Physical seats
venuesRouter.post(
  "/:venueId/sections/:sectionId/seats",
  protectRoute,
  restrictTo(UserRole.ORGANIZER, UserRole.ADMIN),
  validateParam(venueSectionParamSchema),
  validateBody(bulkCreateSeatsSchema),
  venuesController.bulkCreateSeats,
);

venuesRouter.get(
  "/:venueId/seats",
  validateParam(venueNestedParamSchema),
  venuesController.getPhysicalSeatingLayout,
);

export { venuesRouter };
