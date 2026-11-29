import { Neighborhoods, type Neighborhoods as Neighborhood } from "@shared/types/neighborhoods";
import { Weekday, type Weekday as WeekdayType } from "@shared/types/weekdays";
import { vehicleSchema } from "@vehicle/vehicleTypes";
import type { VehicleOptionalId } from "@vehicle/vehicleTypes";
import z from "zod";

export interface CreateRecurringOffer {
  vehicle: VehicleOptionalId;
  seatsCapacity: number;
  origin: Neighborhood;
  destination: Neighborhood;
  departureTime: string;
  isRoundTrip: boolean;
  returnTime: string | null;
  weekDays: WeekdayType[];
  dateLimit: string;
  description: string | null;
}

export interface RecurringOfferSummary {
  id: number;
  origin: Neighborhood;
  destination: Neighborhood;
  departureTime: string;
  isRoundTrip: boolean;
  returnTime: string | null;
  seatsCapacity: number;
  weekDays: WeekdayType[];
  dateLimit: string;
}

export interface RecurringOffer extends RecurringOfferSummary {
  vehicle: VehicleOptionalId;
  description: string | null;
  lastCreated: string | null;
  createdAt: string;
  updatedAt: string;
}

export const recurringOfferFormSchema = z
  .object({
    origin: z.enum(Neighborhoods, { message: "Escolha uma origem válida" }),
    destination: z.enum(Neighborhoods, { message: "Escolha um destino válido" }),
    daysOfWeek: z.array(z.enum(Weekday)).min(1, "Selecione ao menos um dia da semana"),
    departureTime: z.iso.time({ precision: -1, error: "Informe o horário de saída" }),
    dateLimit: z.iso.date("Informe a data limite"),
    isRoundTrip: z.boolean(),
    returnTime: z.iso.time({ precision: -1, error: "Informe um horário válido" }).or(z.literal("")),
    vehicleId: z.string().optional(),
    model: z.string().trim().min(1, "O modelo é obrigatório").max(50, "O modelo deve ter no máximo 50 caracteres"),
    color: z.string().trim().min(1, "A cor é obrigatória").max(30, "A cor deve ter no máximo 30 caracteres"),
    plate: vehicleSchema.shape.plate,
    seatsCapacity: z.number().int().min(1, "Mínimo de 1 vaga").max(4, "Máximo de 4 vagas"),
    description: z.string().trim().max(500, "Máximo de 500 caracteres").optional(),
  })
  .superRefine((data, ctx) => {
    if (data.dateLimit < new Date().toLocaleDateString("sv-SE")) {
      ctx.addIssue({
        code: "custom",
        path: ["dateLimit"],
        message: "A data limite não pode ser anterior a hoje",
      });
    }

    if (data.origin === data.destination) {
      ctx.addIssue({
        code: "custom",
        path: ["destination"],
        message: "A origem e o destino devem ser diferentes",
      });
    }

    if (data.daysOfWeek.some((day) => day === Weekday.SATURDAY || day === Weekday.SUNDAY)) {
      ctx.addIssue({
        code: "custom",
        path: ["daysOfWeek"],
        message: "Escolha apenas dias úteis (segunda a sexta)",
      });
    }

    if (data.isRoundTrip) {
      if (!data.returnTime) {
        ctx.addIssue({
          code: "custom",
          path: ["returnTime"],
          message: "Informe o horário de volta",
        });
      } else if (data.returnTime <= data.departureTime) {
        ctx.addIssue({
          code: "custom",
          path: ["returnTime"],
          message: "A volta deve ser depois da saída",
        });
      }
    }
  });

export type RecurringOfferFormValues = z.infer<typeof recurringOfferFormSchema>;
