import { PageHeader } from "@shared/components/navigation/PageHeader";
import SubmitButton from "@shared/components/form/SubmitButton";
import { Check, ChevronDown, CirclePlus, LoaderCircle, Minus, Plus } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import * as Switch from "@radix-ui/react-switch";
import { Controller, useForm, useWatch } from "react-hook-form";
import { SuccessModal } from "@shared/components/modals/SucessModal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { offerToForm, rideOfferSchema } from "./offerTypes";
import { zodResolver } from "@hookform/resolvers/zod";
import { create, get, update } from "./offerService";
import type z from "zod";
import { Ripples } from "react-ripples-continued";
import { getAll as getVehicles } from "@vehicle/vehicleService";
import { useAuthStore } from "@auth/authStore";
import NeighborhoodCombobox from "@shared/components/form/NeighborhoodCombobox";
import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from "@headlessui/react";
import { getCounterpart, Neighborhoods } from "@shared/types/neighborhoods";
import { weekdayLabels, workdays } from "@shared/types/weekdays";
import { getMaxDate, getMinDate } from "@shared/utils/dateLimits";
import { createForRequest } from "@ride-booking/bookingService";
import {
  create as createRecurring,
  get as getRecurring,
  update as updateRecurring,
} from "@recurring-offer/recurringOfferService";
import { recurringOfferToForm } from "@recurring-offer/recurringOfferTypes";

const isNeighborhood = (value: string | null): value is Neighborhoods =>
  Object.values(Neighborhoods).includes(value as Neighborhoods);

export default function OfferForm({ recurring = false }: { recurring?: boolean }) {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [successOpen, setSuccessOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const userAddress = useAuthStore((s) => s.user?.address);

  const [searchParams] = useSearchParams();

  const requestId = !isEdit ? Number(searchParams.get("request_id")) || null : null;
  const originParam = searchParams.get("origin");
  const destinationParam = searchParams.get("destination");
  const startParam = requestId ? searchParams.get("start") : null;
  const endParam = requestId ? searchParams.get("end") : null;
  const requestDate = startParam?.slice(0, 10);
  const startTime = startParam?.slice(11, 16);
  const endTime = endParam?.slice(11, 16);
  const startsRecurring = !isEdit && !requestId && searchParams.get("recurring") === "true";

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(rideOfferSchema),
    mode: "onTouched",
    shouldUnregister: true,
    defaultValues: {
      origin: isNeighborhood(originParam) ? originParam : (userAddress ?? undefined),
      destination: isNeighborhood(destinationParam) ? destinationParam : Neighborhoods.IFNMG,
      isRoundTrip: false,
      isRecurring: startsRecurring,
      daysOfWeek: [],
      date: requestDate ?? getMinDate(),
      seatsCapacity: 1,
    },
  });

  const date = useWatch({ control, name: "date" });
  const dateLimit = useWatch({ control, name: "date" });
  const departureTime = useWatch({ control, name: "departureTime" });
  const returnTime = useWatch({ control, name: "returnTime" });

  const { data: vehicles = [], isLoading: isLoadingVehicles } = useQuery({
    queryKey: ["vehicles"],
    queryFn: getVehicles,
  });

  const autoVehicleId = !isEdit && vehicles.length === 1 ? String(vehicles[0].id) : undefined;
  const watchedVehicleId = useWatch({ control, name: "vehicleId" });

  const selectedVehicle = vehicles.find((v) => String(v.id) === String(watchedVehicleId ?? autoVehicleId));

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
      setValue("seatsCapacity", selectedVehicle.capacity, { shouldValidate: true });
    }
  }, [selectedVehicle, setValue]);

  const isRoundTrip = useWatch({
    control,
    name: "isRoundTrip",
  });

  const watchedIsRecurring = useWatch({
    control,
    name: "isRecurring",
  });
  const isRecurringLocked = recurring || startsRecurring;
  const isRecurring = isRecurringLocked || watchedIsRecurring;

  const { data: offer, isLoading: isLoadingOffer } = useQuery({
    queryKey: ["ride-offers", id],
    queryFn: () => get(Number(id)),
    enabled: isEdit && !recurring,
  });

  const { data: recurringOffer, isLoading: isLoadingRecurringOffer } = useQuery({
    queryKey: ["recurring-offers", Number(id)],
    queryFn: () => getRecurring(Number(id)),
    enabled: isEdit && recurring,
  });

  useEffect(() => {
    if (offer && !isLoadingVehicles) {
      reset(offerToForm(offer));
    }
  }, [offer, isLoadingVehicles, reset]);

  useEffect(() => {
    if (recurringOffer && !isLoadingVehicles) {
      reset(recurringOfferToForm(recurringOffer));
    }
  }, [recurringOffer, isLoadingVehicles, reset]);

  const {
    mutate: saveOffer,
    isPending: isSubmitting,
    data: responseId,
    variables,
  } = useMutation({
    mutationFn: (data: z.infer<typeof rideOfferSchema>) => {
      if (isEdit) return recurring ? updateRecurring(Number(id), data) : update(Number(id), data);
      return data.isRecurring ? createRecurring(data) : create(data);
    },
    onSuccess: async (created, data) => {
      if (data.isRecurring) {
        queryClient.invalidateQueries({ queryKey: ["recurring-offers"] });
      } else if (requestId) {
        await createForRequest(requestId, { rideOfferId: created.id });
        queryClient.invalidateQueries({ queryKey: ["ride-requests", requestId, "bookings"] });
        queryClient.invalidateQueries({ queryKey: ["ride-offers", Number(created.id), "bookings"] });
      }
      queryClient.invalidateQueries({ queryKey: ["ride-offers"] });
      setSuccessOpen(true);
    },
  });

  const onSubmit = (data: z.infer<typeof rideOfferSchema>) => {
    if (requestDate && startTime && endTime) {
      if (data.date !== requestDate) {
        setError("date", {
          type: "validate",
          message: "Para atender ao pedido, a data deve ser a mesma dele",
        });
        return;
      }
      if (data.departureTime < startTime || data.departureTime > endTime) {
        setError("departureTime", {
          type: "validate",
          message: `Para atender ao pedido, o horário deve estar entre ${startTime} e ${endTime}`,
        });
        return;
      }
    }
    saveOffer({ ...data, isRecurring: isRecurringLocked || data.isRecurring });
  };

  const syncCounterpart = (other: "origin" | "destination") => (value: Neighborhoods | null) => {
    if (!value) return;
    setValue(other, getCounterpart(value, userAddress) as Neighborhoods, { shouldValidate: !!errors[other] });
  };

  if ((isEdit && (isLoadingOffer || isLoadingRecurringOffer)) || isLoadingVehicles) {
    return (
      <div className="flex-center flex-1">
        <LoaderCircle className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  const title = recurring ? "Editar Recorrente" : isEdit ? "Editar Oferta" : "Criar Oferta";
  const savedRecurring = recurring || variables?.isRecurring;
  const successMessage = savedRecurring
    ? isEdit
      ? "Oferta recorrente atualizada com sucesso!"
      : "Oferta recorrente criada com sucesso!"
    : isEdit
      ? "Oferta atualizada com sucesso!"
      : "Oferta criada com sucesso!";

  return (
    <>
      <title>{title}</title>
      <PageHeader title={title} />

      <form className="flex-column flex-1 gap-4" onSubmit={handleSubmit(onSubmit)}>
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

          {(!isEdit || recurring) && !requestId && (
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
          )}

          {!isRecurring && (
            <div className="field">
              <label htmlFor="date">Data</label>
              <div className="relative">
                <input
                  {...register("date")}
                  aria-invalid={errors.date ? "true" : "false"}
                  type="date"
                  id="date"
                  className="read-only:cursor-not-allowed read-only:opacity-60"
                  readOnly={!!requestDate}
                  min={requestDate ?? getMinDate()}
                  max={requestDate ?? getMaxDate()}
                ></input>
                {!date && (
                  <span aria-hidden="true" className="placeholder-time-date">
                    dd/mm/aaaa
                  </span>
                )}
              </div>
              {errors.date && <span>{errors.date.message}</span>}
            </div>
          )}

          <div className="flex gap-4">
            <div className="field w-full">
              <label htmlFor="departureTime">Horário de Ida</label>
              <div className="relative">
                <input
                  {...register("departureTime")}
                  aria-invalid={errors.departureTime ? "true" : "false"}
                  type="time"
                  id="departureTime"
                />
                {!departureTime && (
                  <span aria-hidden="true" className="placeholder-time-date">
                    HH:mm
                  </span>
                )}
              </div>
              {errors.departureTime && <span>{errors.departureTime.message}</span>}
            </div>
            {isRoundTrip && (
              <div className="field w-full">
                <label htmlFor="returnTime">Horário de Volta</label>
                <div className="relative">
                  <input
                    {...register("returnTime")}
                    aria-invalid={errors.returnTime ? "true" : "false"}
                    type="time"
                    id="returnTime"
                  ></input>
                  {!returnTime && (
                    <span aria-hidden="true" className="placeholder-time-date">
                      HH:mm
                    </span>
                  )}
                </div>
                {errors.returnTime && <span>{errors.returnTime.message}</span>}
              </div>
            )}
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
                    onClick={() => field.onChange(Math.max((field.value ?? 1) - 1, 1))}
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
                    onClick={() => field.onChange(Math.min((field.value ?? 1) + 1, 4))}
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
              aria-invalid={errors.description ? "true" : "false"}
              placeholder="Descreva aqui os pontos de encontro, regras e outras informações que deseja mostrar aos passageiros"
              id="description"
            />
            {errors.description && <span>{errors.description.message}</span>}
          </div>

          <Controller
            name="isRecurring"
            control={control}
            render={({ field }) =>
              !isEdit && !requestId && !startsRecurring ? (
                <div className="flex items-center gap-2.5 md:col-span-2">
                  <Switch.Root
                    id="isRecurring"
                    className="switch-root"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  >
                    <Switch.Thumb className="switch-thumb" />
                  </Switch.Root>
                  <label htmlFor="isRecurring">Oferta Recorrente</label>
                </div>
              ) : (
                <></>
              )
            }
          />

          {isRecurring && (
            <>
              <div className="field">
                <label>Dias da semana</label>
                <Controller
                  name="daysOfWeek"
                  control={control}
                  render={({ field }) => {
                    return (
                      <div
                        className="flex gap-2"
                        role="group"
                        aria-label="Dias da semana"
                        aria-invalid={errors.daysOfWeek ? "true" : "false"}
                      >
                        {workdays.map((value) => {
                          const isSelected = field.value?.includes(value) ?? false;

                          return (
                            <button
                              key={value}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() =>
                                field.onChange(
                                  isSelected
                                    ? field.value?.filter((day) => day !== value)
                                    : [...(field.value ?? []), value],
                                )
                              }
                              className={`min-h-12.5 w-full cursor-pointer rounded-lg px-3 text-sm text-slate-900 transition-all ${
                                isSelected ? "bg-primary-selected box-shadow" : "bg-neutral-light"
                              }`}
                            >
                              {weekdayLabels[value]}
                            </button>
                          );
                        })}
                      </div>
                    );
                  }}
                />
                {errors.daysOfWeek && <span>{errors.daysOfWeek.message}</span>}
              </div>

              <div className="field">
                <label htmlFor="dateLimit">Gerar ofertas até</label>
                <div className="relative">
                  <input
                    {...register("dateLimit")}
                    id="dateLimit"
                    type="date"
                    min={getMinDate()}
                    aria-invalid={errors.dateLimit ? "true" : "false"}
                  />
                  {!dateLimit && (
                    <span aria-hidden="true" className="placeholder-time-date">
                      dd/mm/aaaa
                    </span>
                  )}
                </div>
                {errors.dateLimit && <span>{errors.dateLimit.message}</span>}
              </div>
            </>
          )}
        </section>

        <SubmitButton isSubmitting={isSubmitting} text={isEdit ? "Salvar Oferta" : "Criar Oferta"} />
      </form>
      <SuccessModal
        message={successMessage}
        open={successOpen}
        onClose={() => {
          setSuccessOpen(false);
          if (isEdit) {
            navigate(-1);
          } else {
            navigate(savedRecurring ? "/recurring-offers" : `/offers/${responseId?.id}`, { replace: true });
          }
        }}
      />
    </>
  );
}
