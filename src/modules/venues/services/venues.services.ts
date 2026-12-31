import { UserRole } from "../../../generated/prisma/enums.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../../shared/errors/httpErrors.js";
import { venuesRepository } from "../repository/venues.repository.js";
import type {
  CreateVenueInput,
  UpdateVenueInput,
  ListVenuesQuery,
  CreateVenueSectionInput,
  UpdateVenueSectionInput,
  BulkCreateSeatsInput,
  SeatCoordinate,
} from "../dto/venues.dto.js";
import type {
  VenueSummaryDTO,
  PaginatedVenueDTO,
  VenueDetailsDTO,
  SectionSummaryDTO,
  BulkSeatsResultDTO,
  PhysicalSeatingLayoutDTO,
} from "../dto/venues.dto.js";
import type { Venue, VenueSection } from "../../../generated/prisma/client.js";

export interface AuthActor {
  userId: string;
  role: UserRole;
}

// Promise return types

export class VenuesService {
  private assertVenueOwnership(
    venueOrganizerId: string,
    actor: AuthActor,
  ): void {
    if (actor.role !== UserRole.ADMIN && venueOrganizerId !== actor.userId) {
      throw new ForbiddenError(
        "You do not have permission to manage this venue",
      );
    }
  }

  async createVenue(actor: AuthActor, input: CreateVenueInput): Promise<Venue> {
    return venuesRepository.createVenue(actor.userId, input);
  }

  async listVenues(query: ListVenuesQuery): Promise<PaginatedVenueDTO> {
    const { items, total, page, limit } =
      await venuesRepository.findAllVenues(query);
    return {
      venues: items.map((v) => ({
        id: v.id,
        organizerId: v.organizerId,
        name: v.name,
        address: v.address,
        city: v.city,
        capacity: v.capacity,
        sectionsCount: v._count.sections,
        eventsCount: v._count.events,
        createdAt: v.createdAt,
        updatedAt: v.updatedAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async listMyVenues(actor: AuthActor): Promise<VenueSummaryDTO[]> {
    const venues = await venuesRepository.findVenuesByOrganizer(actor.userId);
    return venues.map((v) => ({
      id: v.id,
      organizerId: v.organizerId,
      name: v.name,
      address: v.address,
      city: v.city,
      capacity: v.capacity,
      sectionsCount: v._count.sections,
      eventsCount: v._count.events,
      createdAt: v.createdAt,
      updatedAt: v.updatedAt,
    }));
  }

  async getVenueDetails(venueId: string): Promise<VenueDetailsDTO> {
    const venue = await venuesRepository.findVenueByIdWithDetails(venueId);
    if (!venue) {
      throw new NotFoundError("Venue not found");
    }

    const totalConfiguredSeats = venue.sections.reduce(
      (sum, section) => sum + section._count.seats,
      0,
    );

    return {
      id: venue.id,
      organizerId: venue.organizerId,
      name: venue.name,
      address: venue.address,
      city: venue.city,
      capacity: venue.capacity,
      totalConfiguredSeats,
      eventsCount: venue._count.events,
      sections: venue.sections.map((s) => ({
        id: s.id,
        name: s.name,
        seatCount: s._count.seats,
      })),
      createdAt: venue.createdAt,
      updatedAt: venue.updatedAt,
    };
  }

  async updateVenue(
    venueId: string,
    actor: AuthActor,
    input: UpdateVenueInput,
  ): Promise<Venue> {
    const venue = await venuesRepository.findVenueById(venueId);
    if (!venue) {
      throw new NotFoundError("Venue not found");
    }

    this.assertVenueOwnership(venue.organizerId, actor);

    if (input.capacity !== undefined) {
      const configuredSeats =
        await venuesRepository.countTotalSeatsInVenue(venueId);
      if (input.capacity < configuredSeats) {
        throw new BadRequestError(
          `Cannot reduce venue capacity (${input.capacity}) below current configured seat count (${configuredSeats})`,
        );
      }
    }
    return venuesRepository.updateVenue(venueId, input);
  }

  async deleteVenue(
    venueId: string,
    actor: AuthActor,
  ): Promise<{ deleted: true; id: string }> {
    const venue = await venuesRepository.findVenueById(venueId);
    if (!venue) {
      throw new NotFoundError("Venue not found");
    }

    this.assertVenueOwnership(venue.organizerId, actor);

    const associatedEventsCounts =
      await venuesRepository.countEventsInVenue(venueId);

    if (associatedEventsCounts > 0) {
      throw new ConflictError("Cannot delete venue with associated events");
    }
    await venuesRepository.deleteVenue(venueId);
    return { deleted: true, id: venueId };
  }

  //   --- Venue Sections ---
  async createSection(
    venueId: string,
    actor: AuthActor,
    input: CreateVenueSectionInput,
  ): Promise<VenueSection> {
    const venue = await venuesRepository.findVenueById(venueId);
    if (!venue) {
      throw new NotFoundError("Venue not found");
    }

    this.assertVenueOwnership(venue.organizerId, actor);

    // Prisma p2002 on @@unique([venueId, name]) maps to 409 Conflict via globalErrorHandler
    return venuesRepository.createSection(venueId, input.name);
  }

  async listSections(venueId: string): Promise<SectionSummaryDTO[]> {
    const venue = await venuesRepository.findVenueById(venueId);
    if (!venue) {
      throw new NotFoundError("Venue not found");
    }

    const sections = await venuesRepository.findSectionsByVenue(venueId);
    return sections.map((s) => ({
      id: s.id,
      venueId: s.venueId,
      name: s.name,
      seatCount: s._count.seats,
    }));
  }

  async updateSection(
    venueId: string,
    sectionId: string,
    actor: AuthActor,
    input: UpdateVenueSectionInput,
  ): Promise<VenueSection> {
    const venue = await venuesRepository.findVenueById(venueId);

    if (!venue) {
      throw new NotFoundError("Venue not found");
    }

    this.assertVenueOwnership(venue.organizerId, actor);

    const section = await venuesRepository.findSectionById(sectionId);
    if (!section || section.venueId !== venueId) {
      throw new NotFoundError("Venue section not found");
    }

    return venuesRepository.updateSection(sectionId, input.name);
  }

  //  --- Bulk Physical Seats ---
  async bulkCreateSeats(
    venueId: string,
    sectionId: string,
    actor: AuthActor,
    input: BulkCreateSeatsInput,
  ): Promise<BulkSeatsResultDTO> {
    const venue = await venuesRepository.findVenueById(venueId);
    if (!venue) {
      throw new NotFoundError("Venue not found");
    }

    this.assertVenueOwnership(venue.organizerId, actor);

    const section = await venuesRepository.findSectionById(sectionId);
    if (!section || section.venueId !== venueId) {
      throw new NotFoundError("Venue section not found`");
    }

    // Expand seats either from explicit list or range generator
    const seatList: SeatCoordinate[] = [];
    if (input.seats) {
      seatList.push(...input.seats);
    } else if (input.generator) {
      const { rows, startNumber, endNumber, prefix = "" } = input.generator;
      for (const row of rows) {
        for (let num = startNumber; num <= endNumber; num++) {
          seatList.push({
            row,
            number: `${prefix}${num}`,
          });
        }
      }
    }
    if (seatList.length === 0) {
      throw new BadRequestError("No seats generated from input");
    }

    // Check intra-payload duplicates before hitting DB
    const seen = new Set<string>();
    for (const seat of seatList) {
      const key = `${seat.row}::${seat.number}`;
      if (seen.has(key)) {
        throw new BadRequestError(
          `Duplicate seat in request payload: Row "${seat.row}", Seat "${seat.number}"`,
        );
      }
      seen.add(key);
    }

    // Befor venue physical capacity ceiling
    const currentSeatCount =
      await venuesRepository.countTotalSeatsInVenue(venueId);
    if (currentSeatCount + seatList.length > venue.capacity) {
      throw new BadRequestError(
        `Adding ${seatList.length} seats exceeds venue capacity (${venue.capacity}). Current seats: ${currentSeatCount}`,
      );
    }

    // Prisma P2002 0n @@unique([sectionId, row, number]) maps to 409 Conflict via globalErrorHandler
    const createdCount = await venuesRepository.createSeatsBulk(
      sectionId,
      seatList,
    );

    return {
      venueId,
      sectionId,
      createdCount,
      totalVenueSeats: currentSeatCount + createdCount,
      remainingCapacity: venue.capacity - (currentSeatCount + createdCount),
    };
  }

  async getPhysicalSeatingLayout(
    venueId: string,
  ): Promise<PhysicalSeatingLayoutDTO> {
    const venue = await venuesRepository.findVenueById(venueId);
    if (!venue) {
      throw new NotFoundError("Venue not found");
    }

    const sectionsWithSeats =
      await venuesRepository.findPhysicalLayoutByVenue(venueId);

    let totalSeats = 0;
    const sections = sectionsWithSeats.map((section) => {
      totalSeats += section.seats.length;

      // Group seats by row while preserving order
      const rowsMap = new Map<string, Array<{ id: string; number: string }>>();
      for (const seat of section.seats) {
        const existing = rowsMap.get(seat.row) ?? [];
        existing.push({ id: seat.id, number: seat.number });
        rowsMap.set(seat.row, existing);
      }

      return {
        id: section.id,
        name: section.name,
        seatCount: section.seats.length,
        rows: Array.from(rowsMap.entries()).map(([row, seats]) => ({
          row,
          seats,
        })),
      };
    });

    return {
      venueId: venue.id,
      venueName: venue.name,
      capacity: venue.capacity,
      totalSeats,
      sections,
    };
  }
}

export const venuesService = new VenuesService();
