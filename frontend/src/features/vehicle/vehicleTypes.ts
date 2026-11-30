import z from "zod";

export const vehicleColors = ["Azul", "Prata", "Branco", "Preto", "Vermelho"] as const;

const vehicleColorStyles: Record<string, { dot: string; icon: string }> = {
  azul: { dot: "bg-blue-600", icon: "text-blue-600" },
  prata: { dot: "bg-slate-400", icon: "text-slate-400" },
  branco: { dot: "border border-slate-300 bg-white", icon: "text-slate-300" },
  preto: { dot: "bg-slate-900", icon: "text-slate-900" },
  vermelho: { dot: "bg-red-600", icon: "text-red-600" },
};

export function getVehicleColorStyle(color: string) {
  return (
    vehicleColorStyles[color.trim().toLocaleLowerCase("pt-BR")] ?? {
      dot: "bg-neutral-dark",
      icon: "text-neutral-dark",
    }
  );
}

export const vehicleSchema = z.object({
  model: z.string().trim().min(1, "O modelo é obrigatório").max(50, "O modelo deve ter no máximo 50 caracteres"),

  color: z.string().trim().min(1, "A cor é obrigatória").max(30, "A cor deve ter no máximo 30 caracteres"),

  plate: z
    .union([
      z
        .string()
        .regex(
          /^([A-Z]{3}[0-9]{4}|[A-Z]{3}[0-9][A-Z][0-9]{2})$/,
          "A placa deve seguir o padrão antigo (ABC1234) ou Mercosul (ABC1D23)",
        ),
      z.literal(""),
      z.null(),
    ])
    .optional(),

  capacity: z.number().int().min(1, "Capacidade mínima é 1").max(4, "Capacidade máxima é 4"),
});

export interface Vehicle {
  id: number;
  model: string;
  color: string;
  plate: string | null;
  capacity: number;
}

export interface VehicleOptionalId extends Omit<Vehicle, "id"> {
  id?: number;
}
