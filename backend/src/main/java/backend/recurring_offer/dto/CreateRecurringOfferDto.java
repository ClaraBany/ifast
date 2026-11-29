package backend.recurring_offer.dto;

import backend.shared.enums.Neighborhoods;
import backend.vehicle.VehicleDto;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;

public record CreateRecurringOfferDto(
        @NotNull @Valid
        VehicleDto vehicle,

        @NotNull
        @Min(value = 1, message = "A oferta deve ter no mínimo uma vaga")
        @Max(value = 4, message = "A oferta deve ter no máximo quatro vagas")
        Integer seatsCapacity,

        @NotNull(message = "Escolha uma origem válida")
        Neighborhoods origin,

        @NotNull(message = "Escolha um destino válido")
        Neighborhoods destination,

        @NotNull(message = "Informe o horário de saída")
        LocalTime departureTime,

        @NotNull
        Boolean isRoundTrip,

        LocalTime returnTime,

        @NotEmpty(message = "Escolha ao menos um dia da semana")
        Set<@NotNull DayOfWeek> weekDays,

        @NotNull(message = "Informe a data limite")
        @FutureOrPresent(message = "A data não pode ser anterior a hoje")
        LocalDate dateLimit,

        @Size(max = 500, message = "Máximo de 500 caracteres")
        String description
) {
    @JsonIgnore
    @AssertTrue(message = "Horário de retorno é obrigatório para viagem de ida e volta")
    public boolean isReturnTimeValid() {
        return !Boolean.TRUE.equals(isRoundTrip) || returnTime != null;
    }

    @JsonIgnore
    @AssertTrue(message = "Horário de retorno deve ser posterior ao de saída")
    public boolean isReturnAfterDeparture() {
        return returnTime == null
                || departureTime == null
                || returnTime.isAfter(departureTime);
    }

    @JsonIgnore
    @AssertTrue(message = "Origem e destino devem ser diferentes")
    public boolean isOriginDifferentFromDestination() {
        return origin == null || destination == null || !origin.equals(destination);
    }

    @JsonIgnore
    @AssertTrue(message = "Escolha apenas dias úteis (segunda a sexta)")
    public boolean isWeekDaysOnlyBusinessDays() {
        return weekDays == null
                || weekDays.stream().noneMatch(d -> d == DayOfWeek.SATURDAY || d == DayOfWeek.SUNDAY);
    }
}