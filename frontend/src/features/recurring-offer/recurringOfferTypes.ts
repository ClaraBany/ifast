import type { Neighborhoods } from "@shared/types/neighborhoods";
import type { Weekday } from "@shared/types/weekdays";
import type { VehicleOptionalId } from "@vehicle/vehicleTypes";
import type { rideOfferSchema } from "@ride-offer/offerTypes";
import type z from "zod";

export interface CreateRecurringOffer {
  vehicle: VehicleOptionalId;
  seatsCapacity: number;
  origin: Neighborhoods;
  destination: Neighborhoods;
  departureTime: string;
  isRoundTrip: boolean;
  returnTime: string | null;
  weekDays: Weekday[];
  dateLimit: string;
  description: string | null;
}

export interface RecurringOfferSummary {
  id: number;
  origin: Neighborhoods;
  destination: Neighborhoods;
  departureTime: string;
  isRoundTrip: boolean;
  returnTime: string | null;
  seatsCapacity: number;
  weekDays: Weekday[];
  dateLimit: string;
}

export interface RecurringOffer extends RecurringOfferSummary {
  vehicle: VehicleOptionalId;
  description: string | null;
  lastCreated: string | null;
  createdAt: string;
  updatedAt: string;
}

export function recurringOfferToForm(offer: RecurringOffer): z.input<typeof rideOfferSchema> {
  return {
    origin: offer.origin,
    destination: offer.destination,
    isRoundTrip: offer.isRoundTrip,
    isRecurring: true,

    daysOfWeek: offer.weekDays,
    dateLimit: offer.dateLimit,

    departureTime: offer.departureTime.slice(0, 5),
    returnTime: offer.returnTime?.slice(0, 5) ?? "",

    vehicleId: offer.vehicle.id ? String(offer.vehicle.id) : "",
    plate: offer.vehicle.plate ?? "",
    model: offer.vehicle.model,
    color: offer.vehicle.color,

    seatsCapacity: offer.seatsCapacity,
    description: offer.description ?? "",
  };
}
