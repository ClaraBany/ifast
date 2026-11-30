package backend.recurring_offer.dto;

import backend.recurring_offer.RecurringOffer;
import backend.shared.enums.Neighborhoods;
import backend.vehicle.VehicleDto;
import lombok.Getter;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Set;
import java.util.TreeSet;

@Getter
public class RecurringOfferDto {
    private final Long id;
    private final VehicleDto vehicle;
    private final int seatsCapacity;
    private final Neighborhoods origin;
    private final Neighborhoods destination;
    private final LocalTime departureTime;
    private final Boolean isRoundTrip;
    private final LocalTime returnTime;
    private final String description;
    private final Set<DayOfWeek> weekDays;
    private final LocalDate dateLimit;
    private final LocalDate lastCreated;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;

    public RecurringOfferDto(RecurringOffer recurringOffer) {
        this.id = recurringOffer.getId();
        this.vehicle = recurringOffer.getVehicle();
        this.seatsCapacity = recurringOffer.getSeatsCapacity();
        this.origin = recurringOffer.getOrigin();
        this.destination = recurringOffer.getDestination();
        this.departureTime = recurringOffer.getDepartureTime();
        this.isRoundTrip = recurringOffer.getIsRoundTrip();
        this.returnTime = recurringOffer.getReturnTime();
        this.description = recurringOffer.getDescription();
        this.weekDays = new TreeSet<>(recurringOffer.getWeekDays());
        this.dateLimit = recurringOffer.getDateLimit();
        this.lastCreated = recurringOffer.getLastCreated();
        this.createdAt = recurringOffer.getCreatedAt();
        this.updatedAt = recurringOffer.getUpdatedAt();
    }
}