package backend.recurring_offer.dto;

import backend.recurring_offer.RecurringOffer;
import backend.shared.enums.Neighborhoods;
import lombok.Getter;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;
import java.util.TreeSet;

@Getter
public class RecurringOfferSummaryDto {
    private final Long id;
    private final Neighborhoods origin;
    private final Neighborhoods destination;
    private final LocalTime departureTime;
    private final Boolean isRoundTrip;
    private final LocalTime returnTime;
    private final int seatsCapacity;
    private final Set<DayOfWeek> weekDays;
    private final LocalDate dateLimit;

    public RecurringOfferSummaryDto(RecurringOffer recurringOffer) {
        this.id = recurringOffer.getId();
        this.origin = recurringOffer.getOrigin();
        this.destination = recurringOffer.getDestination();
        this.departureTime = recurringOffer.getDepartureTime();
        this.isRoundTrip = recurringOffer.getIsRoundTrip();
        this.returnTime = recurringOffer.getReturnTime();
        this.seatsCapacity = recurringOffer.getSeatsCapacity();
        this.weekDays = new TreeSet<>(recurringOffer.getWeekDays());
        this.dateLimit = recurringOffer.getDateLimit();
    }
}