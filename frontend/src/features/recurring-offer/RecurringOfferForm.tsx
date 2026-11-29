import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import * as Switch from "@radix-ui/react-switch";
import { Check, ChevronDown, CirclePlus, LoaderCircle, Minus, Plus } from "lucide-react";
import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from "@headlessui/react";
import { PageHeader } from "@shared/components/navigation/PageHeader";
import NeighborhoodCombobox from "@shared/components/form/NeighborhoodCombobox";
import SubmitButton from "@shared/components/form/SubmitButton";
import { SuccessModal } from "@shared/components/modals/SucessModal";
import RetryError from "@shared/components/RetryError";
import { Ripples } from "react-ripples-continued";
import { useAuthStore } from "@auth/authStore";
import { getCounterpart, Neighborhoods } from "@shared/types/neighborhoods";
import { weekdayLabels, workdays } from "@shared/types/weekdays";
import { getMinDate } from "@shared/utils/dateLimits";
import { getAll as getVehicles } from "@vehicle/vehicleService";
import { create, get, update } from "./recurringOfferService";
import { recurringOfferFormSchema, type RecurringOfferFormValues } from "./recurringOfferTypes";

export default function RecurringOfferForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const offerId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [successOpen, setSuccessOpen] = useState(false);
  const userAddress = useAuthStore((s) => s.user?.address);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<RecurringOfferFormValues>({
    resolver: zodResolver(recurringOfferFormSchema),
    mode: "onTouched",
    defaultValues: {
      origin: userAddress ?? undefined,
      destination: Neighborhoods.IFNMG,
      daysOfWeek: [],
      departureTime: "",
      dateLimit: getMinDate(),
      isRoundTrip: false,
      returnTime: "",
      model: "",
      color: "",
      plate: "",
      seatsCapacity: 1,
      description: "",
    },
  });

  const {
    data: vehicles = [],
    isLoading: isLoadingVehicles,
    isFetching: isFetchingVehicles,
    refetch: refetchVehicles,
    isError: isVehiclesError,
  } = useQuery({
    queryKey: ["vehicles"],
    queryFn: getVehicles,
  });

  const {
    data: offer,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["recurring-offers", offerId],
    queryFn: () => get(offerId),
    enabled: isEdit && Number.isInteger(offerId) && offerId > 0,
  });

  const autoVehicleId = !isEdit && vehicles.length === 1 ? String(vehicles[0].id) : undefined;
  const watchedVehicleId = useWatch({ control, name: "vehicleId" });
  const isRoundTrip = useWatch({ control, name: "isRoundTrip" });
  const selectedVehicle = vehicles.find((v) => String(v.id) === String(watchedVehicleId ?? autoVehicleId));

  useEffect(() => {
    if (!offer) return;
    reset({
      origin: offer.origin,
      destination: offer.destination,
      daysOfWeek: offer.weekDays,
      departureTime: offer.departureTime.slice(0, 5),
      dateLimit: offer.dateLimit,
      isRoundTrip: offer.isRoundTrip,
      returnTime: offer.returnTime?.slice(0, 5) ?? "",
      vehicleId: offer.vehicle.id ? String(offer.vehicle.id) : "",
      model: offer.vehicle.model,
      color: offer.vehicle.color,
      plate: offer.vehicle.plate ?? "",
      seatsCapacity: offer.seatsCapacity,
      description: offer.description ?? "",
    });
  }, [offer, reset]);

  useEffect(() => {
    if (isLoadingVehicles) return;

    if (watchedVehicleId && !selectedVehicle) {
      setValue("vehicleId", undefined);
      setValue("plate", undefined);
    }
  }, [isLoadingVehicles, watchedVehicleId, selectedVehicle, setValue]);

  useEffect(() => {
    if (selectedVehicle) {
      setValue("model", selectedVehicle.model, { shouldValidate: true });
      setValue("color", selectedVehicle.color, { shouldValidate: true });
      setValue("plate", selectedVehicle.plate || undefined, { shouldValidate: true });
      setValue("seatsCapacity", Math.min(getValues("seatsCapacity") ?? 1, selectedVehicle.capacity), {
        shouldValidate: true,
      });
    }
  }, [selectedVehicle, setValue, getValues]);

  const { mutate: saveOffer, isPending } = useMutation({
    mutationFn: (form: RecurringOfferFormValues) => (isEdit ? update(offerId, form) : create(form)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["recurring-offers"] }),
        queryClient.invalidateQueries({ queryKey: ["ride-offers"] }),
      ]);
      setSuccessOpen(true);
    },
  });

  const syncCounterpart = (other: "origin" | "destination") => (value: Neighborhoods | null) => {
    if (!value) return;
    setValue(other, getCounterpart(value, userAddress) as Neighborhoods, { shouldValidate: !!errors[other] });
  };

  if (isLoading || isLoadingVehicles) {
    return (
      <div className="flex-center flex-1">
        <LoaderCircle className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  if (isVehiclesError) {
    return <RetryError onRetry={refetchVehicles} isFetching={isFetchingVehicles} />;
  }

  if (isEdit && (isError || !offer)) {
    return <RetryError onRetry={refetch} isFetching={isFetching} />;
  }

  const title = isEdit ? "Editar Oferta Recorrente" : "Criar Oferta Recorrente";

  return (
    <>
      <title>{title}</title>
      <PageHeader title={title} />

      <form className="flex-column flex-1 gap-4" onSubmit={handleSubmit((form) => saveOffer(form))}>
        <section className="form-fields">
          <NeighborhoodCombobox
            control={control}
            name="origin"
            label="Origem"
            placeholder="Escolha a origem da carona"
            onValueChange={syncCounterpart("destination")}
          />
          <NeighborhoodCombobox
            control={control}
            name="destination"
            label="Destino"
            placeholder="Escolha o destino da carona"
            onValueChange={syncCounterpart("origin")}
          />

          <Controller
            name="isRoundTrip"
            control={control}
            render={({ field }) => (
              <div className="flex items-center gap-2.5 md:col-span-2">
                <Switch.Root
                  id="isRoundTrip"
                  className="switch-root"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                >
                  <Switch.Thumb className="switch-thumb" />
                </Switch.Root>
                <label htmlFor="isRoundTrip">Viagem de Ida e Volta</label>
              </div>
            )}
          />

          <div className="flex gap-4">
            <div className="field w-full">
              <label htmlFor="departureTime">Horário de Ida</label>
              <input
                {...register("departureTime")}
                id="departureTime"
                type="time"
                aria-invalid={errors.departureTime ? "true" : "false"}
              />
              {errors.departureTime && <span>{errors.departureTime.message}</span>}
            </div>

            {isRoundTrip && (
              <div className="field w-full">
                <label htmlFor="returnTime">Horário de Volta</label>
                <input
                  {...register("returnTime")}
                  id="returnTime"
                  type="time"
                  aria-invalid={errors.returnTime ? "true" : "false"}
                />
                {errors.returnTime && <span>{errors.returnTime.message}</span>}
              </div>
            )}
          </div>

          <div className="field">
            <label>Dias da semana</label>
            <Controller
              name="daysOfWeek"
              control={control}
              render={({ field }) => (
                <div className="flex gap-2" role="group" aria-label="Dias da semana">
                  {workdays.map((day) => (
                    <button
                      type="button"
                      key={day}
                      aria-pressed={field.value.includes(day)}
                      onClick={() =>
                        field.onChange(
                          field.value.includes(day)
                            ? field.value.filter((selectedDay) => selectedDay !== day)
                            : [...field.value, day],
                        )
                      }
                      className={`min-h-12.5 w-full rounded-lg px-3 text-sm text-slate-900 transition-colors ${
                        field.value.includes(day) ? "bg-primary-selected" : "bg-neutral-light"
                      }`}
                    >
                      {weekdayLabels[day]}
                    </button>
                  ))}
                </div>
              )}
            />
            {errors.daysOfWeek && <span>{errors.daysOfWeek.message}</span>}
          </div>

          <div className="field">
            <label htmlFor="dateLimit">Gerar ofertas até</label>
            <input
              {...register("dateLimit")}
              id="dateLimit"
              type="date"
              min={getMinDate()}
              aria-invalid={errors.dateLimit ? "true" : "false"}
            />
            {errors.dateLimit && <span>{errors.dateLimit.message}</span>}
          </div>

          <div className="flex-column gap-2.5 md:col-span-2">
            <div className="field">
              <label htmlFor="vehicleId">Veículo</label>
              {vehicles.length === 0 ? (
                <Link to={"/vehicles/create"} className="btn btn-lg bg-neutral-light text-slate-900">
                  <CirclePlus />
                  Cadastrar Veículo
                </Link>
              ) : (
                <>
                  <Controller
                    name="vehicleId"
                    control={control}
                    defaultValue={autoVehicleId}
                    render={({ field }) => (
                      <Listbox value={field.value ?? ""} onChange={field.onChange}>
                        <ListboxButton
                          id="vehicleId"
                          ref={(el) => field.ref(el)}
                          aria-invalid={errors.vehicleId ? "true" : "false"}
                          onBlur={field.onBlur}
                          className="input flex items-center justify-between gap-2 text-left"
                        >
                          <span className={selectedVehicle ? "truncate" : "truncate text-neutral-dark"}>
                            {selectedVehicle
                              ? `${selectedVehicle.model}, ${selectedVehicle.color}`
                              : "Escolha um veículo"}
                          </span>
                          <ChevronDown className="shrink-0 text-neutral-dark" size={20} />
                        </ListboxButton>

                        <ListboxOptions anchor="bottom" transition className="dropdown-options">
                          <ListboxOption value="" className="dropdown-option group text-neutral-dark">
                            <Check className="dropdown-check" />
                            Escolha um veículo
                          </ListboxOption>
                          {vehicles.map((v) => (
                            <ListboxOption key={v.id} value={String(v.id)} className="dropdown-option group">
                              <Check className="dropdown-check" />
                              {v.model}, {v.color}
                            </ListboxOption>
                          ))}
                        </ListboxOptions>
                      </Listbox>
                    )}
                  />
                  {errors.vehicleId && <span>{errors.vehicleId.message}</span>}
                </>
              )}
            </div>

            <div className="flex-center gap-2.5">
              <div className="h-px w-full bg-neutral-dark" />
              <p className="text-neutral-dark">ou</p>
              <div className="h-px w-full bg-neutral-dark" />
            </div>

            <div className="flex gap-4">
              <div className="field w-2/3 md:w-full">
                <label htmlFor="model">Modelo</label>
                <input
                  {...register("model")}
                  readOnly={!!selectedVehicle}
                  className="read-only:cursor-not-allowed read-only:opacity-60"
                  aria-invalid={errors.model ? "true" : "false"}
                  type="text"
                  placeholder="Digite o modelo do veículo"
                  id="model"
                ></input>
                {errors.model && <span>{errors.model.message}</span>}
              </div>

              <div className="field w-1/3 md:w-full">
                <label htmlFor="color">Cor</label>
                <input
                  {...register("color")}
                  readOnly={!!selectedVehicle}
                  className="read-only:cursor-not-allowed read-only:opacity-60"
                  aria-invalid={errors.color ? "true" : "false"}
                  type="text"
                  placeholder="Digite a cor do veículo"
                  id="color"
                ></input>
                {errors.color && <span>{errors.color.message}</span>}
              </div>
            </div>
          </div>

          <input type="hidden" {...register("plate")} />

          <div className="field">
            <label htmlFor="seatsCapacity">Capacidade</label>
            <Controller
              name="seatsCapacity"
              control={control}
              render={({ field }) => (
                <div className="flex-center min-h-12.5 w-full rounded-[10px] bg-neutral-light">
                  <button
                    type="button"
                    onClick={() => field.onChange(Math.max(field.value - 1, 1))}
                    aria-label="Diminuir capacidade"
                    className="btn h-full rounded-e-none text-danger"
                  >
                    <Minus size={18} />
                    <Ripples color="var(--ripple-dark)" />
                  </button>
                  <div className="flex w-full justify-between">
                    <div className="h-5 w-px bg-danger" />
                    <p>{field.value}</p>
                    <div className="h-5 w-px bg-primary" />
                  </div>
                  <button
                    type="button"
                    onClick={() => field.onChange(Math.min(field.value + 1, selectedVehicle?.capacity ?? 4))}
                    aria-label="Aumentar capacidade"
                    className="btn h-full rounded-s-none text-primary"
                  >
                    <Plus size={18} />
                    <Ripples color="var(--ripple-dark)" />
                  </button>
                </div>
              )}
            />
            {errors.seatsCapacity && <span>{errors.seatsCapacity.message}</span>}
          </div>

          <div className="field md:col-span-2">
            <label htmlFor="description">
              Descrição <span className="text-neutral-dark">(Opcional)</span>
            </label>
            <textarea
              {...register("description")}
              id="description"
              aria-invalid={errors.description ? "true" : "false"}
              placeholder="Pontos de encontro, regras e outras informações para os passageiros"
            />
            {errors.description && <span>{errors.description.message}</span>}
          </div>
        </section>

        <SubmitButton isSubmitting={isPending} text={isEdit ? "Salvar Oferta Recorrente" : "Criar Oferta Recorrente"} />
      </form>

      <SuccessModal
        message={isEdit ? "Oferta recorrente atualizada com sucesso!" : "Oferta recorrente criada com sucesso!"}
        open={successOpen}
        onClose={() => {
          setSuccessOpen(false);
          navigate("/recurring-offers", { replace: true });
        }}
      />
    </>
  );
}
