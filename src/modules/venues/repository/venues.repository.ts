import { prisma } from "../../../shared/lib/prisma.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import type {
  CreateVenueInput,
  UpdateVenueInput,
  ListVenuesQuery,
  SeatCoordinate,
} from "../dto/venues.dto.js";

// Promise return type for venue
export class VenuesRepository {
  async createVenue(organizerId: string, data: CreateVenueInput) {
    return prisma.venue.create({
      data: {
        organizerId,
        name: data.name,
        address: data.address,
        city: data.city,
        capacity: data.capacity,
      },
    });
  }

  async findAllVenues(query: ListVenuesQuery) {
    const page = Number(query.page) > 0 ? Math.floor(Number(query.page)) : 1;
    const limit =
      Number(query.limit) > 0 ? Math.floor(Number(query.limit)) : 20;

    const where: Prisma.VenueWhereInput = {};

    if (query.city) {
      where.city = { contains: query.city, mode: "insensitive" };
    }
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: "insensitive" } },
        { address: { contains: query.search, mode: "insensitive" } },
        { city: { contains: query.search, mode: "insensitive" } },
      ];
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.venue.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: { sections: true, events: true },
          },
        },
      }),
      prisma.venue.count({ where }),
    ]);
    return { items, total, page, limit };
  }

  async findVenuesByOrganizer(organizerId: string) {
    return prisma.venue.findMany({
      where: { organizerId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { sections: true, events: true },
        },
      },
    });
  }

  async findVenueByIdWithDetails(id: string) {
    return prisma.venue.findUnique({
      where: { id },
      include: {
        sections: {
          orderBy: { name: "asc" },
          include: {
            _count: {
              select: { seats: true },
            },
          },
        },
        _count: {
          select: { events: true },
        },
      },
    });
  }

  async findVenueById(id: string) {
    return prisma.venue.findUnique({
      where: { id },
    });
  }

  async countTotalSeatsInVenue(venueId: string): Promise<number> {
    return prisma.seat.count({
      where: {
        section: { venueId },
      },
    });
  }

  async countEventsInVenue(venueId: string): Promise<number> {
    return prisma.event.count({
      where: { venueId },
    });
  }

  async updateVenue(id: string, data: UpdateVenueInput) {
    const updateData: Prisma.VenueUpdateInput = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.city !== undefined) updateData.city = data.city;
    if (data.capacity !== undefined) updateData.capacity = data.capacity;

    return prisma.venue.update({
      where: { id },
      data: updateData,
    });
  }

  async deleteVenue(id: string) {
    return prisma.venue.delete({
      where: { id },
    });
  }

  //   --- Sections ---
  async createSection(venueId: string, name: string) {
    return prisma.venueSection.create({
      data: { venueId, name },
    });
  }

  async findSectionsByVenue(venueId: string) {
    return prisma.venueSection.findMany({
      where: { venueId },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { seats: true },
        },
      },
    });
  }

  async findSectionById(sectionId: string) {
    return prisma.venueSection.findUnique({
      where: { id: sectionId },
    });
  }

  async updateSection(sectionId: string, name: string) {
    return prisma.venueSection.update({
      where: { id: sectionId },
      data: { name },
    });
  }

  //   --- Physical Seats ---
  async createSeatsBulk(sectionId: string, seats: SeatCoordinate[]) {
    return prisma.$transaction(async (tx) => {
      const created = await tx.seat.createMany({
        data: seats.map((s) => ({
          sectionId,
          row: s.row,
          number: s.number,
        })),
      });
      return created.count;
    });
  }

  async findPhysicalLayoutByVenue(venueId: string) {
    return prisma.venueSection.findMany({
      where: { venueId },
      orderBy: { name: "asc" },
      include: {
        seats: {
          orderBy: [{ row: "asc" }, { number: "asc" }],
        },
      },
    });
  }
}

export const venuesRepository = new VenuesRepository();
