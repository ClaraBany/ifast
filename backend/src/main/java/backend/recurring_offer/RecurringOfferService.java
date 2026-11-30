package backend.recurring_offer;

import backend.recurring_offer.dto.CreateRecurringOfferDto;
import backend.recurring_offer.dto.RecurringOfferDto;
import backend.recurring_offer.dto.RecurringOfferSummaryDto;
import backend.ride_offer.RideOfferService;
import backend.ride_offer.dto.CreateRideOfferDto;
import backend.shared.dto.IdResponseDto;
import backend.user.User;
import jakarta.persistence.EntityNotFoundException;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static backend.shared.constants.RideConstants.MAX_DAYS_AHEAD;

@Service
@AllArgsConstructor
public class RecurringOfferService {
    private final RecurringOfferRepository recurringOfferRepository;
    private final RideOfferService rideOfferService;

    @Transactional(readOnly = true)
    public List<RecurringOfferSummaryDto> getAll(User user) {
        return recurringOfferRepository.findByDriverIdOrderByCreatedAtDesc(user.getId())
            .stream()
            .map(RecurringOfferSummaryDto::new)
            .toList();
    }

    @Transactional(readOnly = true)
    public RecurringOfferDto get(Long id, User user) {
        RecurringOffer recurringOffer = recurringOfferRepository.findByIdAndDriverId(id, user.getId())
            .orElseThrow(EntityNotFoundException::new);

        return new RecurringOfferDto(recurringOffer);
    }

    @Transactional
    public IdResponseDto create(CreateRecurringOfferDto dto, User user) {
        rideOfferService.validateSeats(dto.vehicle(), dto.seatsCapacity());

        RecurringOffer recurringOffer = new RecurringOffer();
        recurringOffer.setDriver(user);
        apply(recurringOffer, dto);

        generate(recurringOffer, LocalDate.now());

        return new IdResponseDto(recurringOfferRepository.save(recurringOffer).getId());
    }

    @Transactional
    public IdResponseDto update(Long id, CreateRecurringOfferDto dto, User user) {
        rideOfferService.validateSeats(dto.vehicle(), dto.seatsCapacity());

        RecurringOffer recurringOffer = recurringOfferRepository.findByIdAndDriverId(id, user.getId())
            .orElseThrow(EntityNotFoundException::new);

        apply(recurringOffer, dto);
        return new IdResponseDto(recurringOfferRepository.save(recurringOffer).getId());
    }

    @Transactional
    public void delete(Long id, User user) {
        RecurringOffer recurringOffer = recurringOfferRepository.findByIdAndDriverId(id, user.getId())
            .orElseThrow(EntityNotFoundException::new);

        recurringOfferRepository.delete(recurringOffer);
    }

    @Transactional
    public void generateOffers(Long id, LocalDate today) {
        RecurringOffer recurringOffer = recurringOfferRepository.findById(id)
                .orElseThrow(EntityNotFoundException::new);

        generate(recurringOffer, today);
    }

    private void generate(RecurringOffer recurringOffer, LocalDate today) {
        LocalDate start = recurringOffer.getLastCreated() == null
                ? today
                : recurringOffer.getLastCreated().plusDays(1);
        if (start.isBefore(today)) {
            start = today;
        }

        LocalDate windowEnd = today.plusDays(MAX_DAYS_AHEAD);
        LocalDate end = recurringOffer.getDateLimit().isBefore(windowEnd)
                ? recurringOffer.getDateLimit()
                : windowEnd;

        if (start.isAfter(end)) {
            return;
        }

        LocalDateTime now = LocalDateTime.now();

        for (LocalDate date = start; !date.isAfter(end); date = date.plusDays(1)) {
            boolean isSelectedDay = recurringOffer.getWeekDays().contains(date.getDayOfWeek());
            boolean departsInFuture = date.atTime(recurringOffer.getDepartureTime()).isAfter(now);

            if (isSelectedDay && departsInFuture) {
                rideOfferService.create(toCreateRideOfferDto(recurringOffer, date), recurringOffer.getDriver());
            }
        }

        recurringOffer.setLastCreated(end);
    }

    private CreateRideOfferDto toCreateRideOfferDto(RecurringOffer recurringOffer, LocalDate date) {
        boolean roundTrip = Boolean.TRUE.equals(recurringOffer.getIsRoundTrip());

        return new CreateRideOfferDto(
            recurringOffer.getVehicle(),
            recurringOffer.getSeatsCapacity(),
            recurringOffer.getOrigin(),
            recurringOffer.getDestination(),
            date.atTime(recurringOffer.getDepartureTime()),
            recurringOffer.getDescription(),
            roundTrip,
            roundTrip ? date.atTime(recurringOffer.getReturnTime()) : null
        );
    }

    private void apply(RecurringOffer entity, CreateRecurringOfferDto dto) {
        entity.setVehicle(dto.vehicle());
        entity.setSeatsCapacity(dto.seatsCapacity());
        entity.setOrigin(dto.origin());
        entity.setDestination(dto.destination());
        entity.setDepartureTime(dto.departureTime());
        entity.setIsRoundTrip(dto.isRoundTrip());
        entity.setReturnTime(Boolean.TRUE.equals(dto.isRoundTrip()) ? dto.returnTime() : null);
        entity.setDescription(dto.description());
        entity.setDateLimit(dto.dateLimit());
        entity.getWeekDays().clear();
        entity.getWeekDays().addAll(dto.weekDays());
    }
}