import { Queue } from "bullmq";
import { redis } from "./redis.js";

export const RESERVATION_EXPIRY_QUEUE = "reservation-expiry";

export interface ReservationExpiryJobData {
  reservationId: string;
  eventId: string;
  seatId: string;
}

export const reservationExpiryQueue = new Queue<ReservationExpiryJobData>(
  RESERVATION_EXPIRY_QUEUE,
  {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    },
  },
);
