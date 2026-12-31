import type { Request, Response } from "express";
import { catchAsync } from "../../../shared/utils/catchAsync.js";
import { sendSuccess } from "../../../shared/utils/response.js";
import { venuesService } from "../services/venues.services.js";
import type {
  CreateVenueInput,
  UpdateVenueInput,
  ListVenuesQuery,
  CreateVenueSectionInput,
  UpdateVenueSectionInput,
  BulkCreateSeatsInput,
} from "../dto/venues.dto.js";

function extractParam(param: string | string[] | undefined): string {
  return Array.isArray(param) ? (param[0] ?? "") : (param ?? "");
}

export const createVenue = catchAsync(async (req: Request, res: Response) => {
  const actor = { userId: req.currentUser!.id, role: req.currentUser!.role };
  const input = req.body as CreateVenueInput;
  const venue = await venuesService.createVenue(actor, input);
  sendSuccess(res, { venue }, 201);
});

export const listVenues = catchAsync(async (req: Request, res: Response) => {
  const query = res.locals.query as ListVenuesQuery;
  const result = await venuesService.listVenues(query);
  sendSuccess(res, { result }, 200);
});

export const listMyVenues = catchAsync(async (req: Request, res: Response) => {
  const actor = { userId: req.currentUser!.id, role: req.currentUser!.role };
  const venues = await venuesService.listMyVenues(actor);
  sendSuccess(res, { venues }, 200);
});

export const getVenueDetails = catchAsync(
  async (req: Request, res: Response) => {
    const paramsId = extractParam(req.params.id!);
    const venue = await venuesService.getVenueDetails(paramsId);
    sendSuccess(res, { venue }, 200);
  },
);

export const updateVenue = catchAsync(async (req: Request, res: Response) => {
  const actor = { userId: req.currentUser!.id, role: req.currentUser!.role };
  const paramsId = extractParam(req.params.id!);
  const input = req.body as UpdateVenueInput;
  const venue = await venuesService.updateVenue(paramsId, actor, input);

  sendSuccess(res, { venue }, 200);
});

export const deleteVenue = catchAsync(async (req: Request, res: Response) => {
  const actor = { userId: req.currentUser!.id, role: req.currentUser!.role };
  const paramsId = extractParam(req.params.id!);
  const result = await venuesService.deleteVenue(paramsId, actor);
  sendSuccess(res, { result }, 200);
});

export const createSection = catchAsync(async (req: Request, res: Response) => {
  const actor = { userId: req.currentUser!.id, role: req.currentUser!.role };
  const venueId = extractParam(req.params.venueId!);
  const input = req.body as CreateVenueSectionInput;
  const section = await venuesService.createSection(venueId, actor, input);
  sendSuccess(res, { section }, 201);
});

export const listSections = catchAsync(async (req: Request, res: Response) => {
  const venueId = extractParam(req.params.venueId!);
  const section = await venuesService.listSections(venueId);
  sendSuccess(res, { section }, 200);
});

export const updateSection = catchAsync(async (req: Request, res: Response) => {
  const actor = { userId: req.currentUser!.id, role: req.currentUser!.role };
  const venueId = extractParam(req.params.venueId!);
  const sectionId = extractParam(req.params.sectionId);
  const input = req.body as UpdateVenueSectionInput;
  const section = await venuesService.updateSection(
    venueId,
    sectionId,
    actor,
    input,
  );

  sendSuccess(res, { section }, 200);
});

export const bulkCreateSeats = catchAsync(
  async (req: Request, res: Response) => {
    const actor = { userId: req.currentUser!.id, role: req.currentUser!.role };
    const venueId = extractParam(req.params.venueId!);
    const sectionId = extractParam(req.params.sectionId);
    const input = req.body as BulkCreateSeatsInput;
    const result = await venuesService.bulkCreateSeats(
      venueId,
      sectionId,
      actor,
      input,
    );
    sendSuccess(res, { result }, 200);
  },
);

export const getPhysicalSeatingLayout = catchAsync(
  async (req: Request, res: Response) => {
    const venueId = extractParam(req.params.venueId!);
    const layout = await venuesService.getPhysicalSeatingLayout(venueId);
    sendSuccess(res, { layout }, 201);
  },
);
