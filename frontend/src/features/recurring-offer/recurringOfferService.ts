import { api } from "@shared/api";
import type { IdResponse } from "@shared/types/common";
import type z from "zod";
import type { rideOfferSchema } from "@ride-offer/offerTypes";
import type { CreateRecurringOffer, RecurringOffer, RecurringOfferSummary } from "./recurringOfferTypes";

function toCreateRecurringOffer(form: z.infer<typeof rideOfferSchema>): CreateRecurringOffer {
  return {
    origin: form.origin,
    destination: form.destination,
    isRoundTrip: form.isRoundTrip,
    departureTime: form.departureTime,
    returnTime: form.isRoundTrip && form.returnTime ? form.returnTime : null,
    weekDays: form.daysOfWeek,
    dateLimit: form.dateLimit!,
    vehicle: {
      id: form.vehicleId ? Number(form.vehicleId) : undefined,
      plate: form.vehicleId ? form.plate || null : null,
      model: form.model,
      color: form.color,
      capacity: form.seatsCapacity,
    },
    seatsCapacity: form.seatsCapacity,
    description: form.description || null,
  };
}

export async function getAll(): Promise<RecurringOfferSummary[]> {
  const response = await api.get<RecurringOfferSummary[]>("/recurring-offers");
  return response.data;
}

export async function create(form: z.infer<typeof rideOfferSchema>): Promise<IdResponse> {
  const response = await api.post<IdResponse>("/recurring-offers", toCreateRecurringOffer(form));
  return response.data;
}

export async function get(offerId: number): Promise<RecurringOffer> {
  const response = await api.get<RecurringOffer>(`/recurring-offers/${offerId}`);
  return response.data;
}

export async function update(offerId: number, form: z.infer<typeof rideOfferSchema>): Promise<IdResponse> {
  const response = await api.put<IdResponse>(`/recurring-offers/${offerId}`, toCreateRecurringOffer(form));
  return response.data;
}

export async function del(offerId: number): Promise<void> {
  await api.delete<void>(`/recurring-offers/${offerId}`);
}
