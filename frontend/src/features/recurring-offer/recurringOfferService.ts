import { api } from "@shared/api";
import type { IdResponse } from "@shared/types/common";
import type { Neighborhoods } from "@shared/types/neighborhoods";
import type { Weekday } from "@shared/types/weekdays";
import type { CreateRecurringOffer, RecurringOffer, RecurringOfferSummary } from "./recurringOfferTypes";

export interface RecurringOfferFormData {
  origin: Neighborhoods;
  destination: Neighborhoods;
  isRoundTrip: boolean;
  departureTime: string;
  returnTime?: string;
  daysOfWeek: Weekday[];
  dateLimit?: string;
  vehicleId?: string;
  plate?: string | null;
  model: string;
  color: string;
  seatsCapacity: number;
  description?: string;
}

function toCreateRecurringOffer(form: RecurringOfferFormData): CreateRecurringOffer {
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

export async function create(form: RecurringOfferFormData): Promise<IdResponse> {
  const response = await api.post<IdResponse>("/recurring-offers", toCreateRecurringOffer(form));
  return response.data;
}

export async function get(offerId: number): Promise<RecurringOffer> {
  const response = await api.get<RecurringOffer>(`/recurring-offers/${offerId}`);
  return response.data;
}

export async function update(offerId: number, form: RecurringOfferFormData): Promise<IdResponse> {
  const response = await api.put<IdResponse>(`/recurring-offers/${offerId}`, toCreateRecurringOffer(form));
  return response.data;
}

export async function del(offerId: number): Promise<void> {
  await api.delete<void>(`/recurring-offers/${offerId}`);
}
