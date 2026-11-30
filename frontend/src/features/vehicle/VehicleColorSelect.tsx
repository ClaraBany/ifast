import { useController, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from "@headlessui/react";
import { Check, ChevronDown } from "lucide-react";
import { VehicleColorDot } from "./VehicleInfo";
import { vehicleColors } from "./vehicleTypes";

interface VehicleColorSelectProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export default function VehicleColorSelect<T extends FieldValues>({
  control,
  name,
  label,
  placeholder = "Escolha uma cor",
  disabled,
  className,
}: VehicleColorSelectProps<T>) {
  const { field, fieldState } = useController({ control, name });
  const value = (field.value ?? "") as string;

  return (
    <div className={className ? `field ${className}` : "field"}>
      <label htmlFor={name}>{label}</label>

      <Listbox value={value} onChange={field.onChange} disabled={disabled}>
        <ListboxButton
          id={name}
          ref={(el) => field.ref(el)}
          aria-invalid={fieldState.error ? "true" : "false"}
          onBlur={field.onBlur}
          className="input flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex min-w-0 items-center gap-2">
            {value && <VehicleColorDot color={value} />}
            <span className={value ? "truncate" : "truncate text-neutral-dark"}>{value || placeholder}</span>
          </span>
          <ChevronDown className="shrink-0 text-neutral-dark" size={20} />
        </ListboxButton>

        <ListboxOptions anchor="bottom" transition className="dropdown-options">
          {vehicleColors.map((color) => (
            <ListboxOption key={color} value={color} className="dropdown-option group">
              <Check className="dropdown-check" />
              <VehicleColorDot color={color} />
              {color}
            </ListboxOption>
          ))}
        </ListboxOptions>
      </Listbox>

      {fieldState.error && <span>{fieldState.error.message}</span>}
    </div>
  );
}
