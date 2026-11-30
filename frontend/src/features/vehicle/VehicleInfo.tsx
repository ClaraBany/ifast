import { Car } from "lucide-react";
import { getVehicleColorStyle, type VehicleOptionalId } from "./vehicleTypes";

type VehicleColorDotProps = {
  color: string;
  className?: string;
};

export function VehicleColorDot({ color, className = "size-4" }: VehicleColorDotProps) {
  return <span aria-hidden className={`shrink-0 rounded-full ${className} ${getVehicleColorStyle(color).dot}`} />;
}

type VehicleInfoProps = {
  vehicle: Pick<VehicleOptionalId, "model" | "color" | "plate" | "capacity">;
  showCapacity?: boolean;
};

export default function VehicleInfo({ vehicle, showCapacity = true }: VehicleInfoProps) {
  return (
    <div className="flex min-w-0 items-center gap-4">
      <div className="flex-center size-15 shrink-0 rounded-2xl bg-neutral-light">
        <Car className={`size-8 ${getVehicleColorStyle(vehicle.color).icon}`} />
      </div>

      <div className="flex min-w-0 flex-col items-start gap-1.5">
        <p className="max-w-full text-label">{vehicle.model}</p>
        {vehicle.plate && <p>Placa: {vehicle.plate}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <VehicleColorDot color={vehicle.color} className="size-2.5" />
            <p>{vehicle.color}</p>
          </div>
          {showCapacity && (
            <p>
              {vehicle.capacity} {vehicle.capacity === 1 ? "lugar" : "lugares"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
