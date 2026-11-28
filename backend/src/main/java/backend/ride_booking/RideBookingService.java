package backend.ride_booking;

import java.time.format.DateTimeFormatter;
import java.util.List;

import backend.notification.NotificationService;
import backend.notification.dto.CreateNotificationDto;
import org.springframework.stereotype.Service;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Transactional;

import backend.ride_booking.dto.CreateRideBookingForRequestDto;
import backend.ride_booking.dto.RideBookingDto;
import backend.ride_booking.enums.InitiatedBy;
import backend.ride_booking.enums.StatusBooking;
import backend.ride_booking.exceptions.DuplicateRideBookingException;
import backend.ride_booking.exceptions.IncompatibleRideBookingException;
import backend.ride_booking.exceptions.InvalidRideBookingStateException;
import backend.ride_offer.RideOffer;
import backend.ride_offer.RideOfferRepository;
import backend.ride_offer.enums.StatusOffer;
import backend.shared.enums.RideListStatus;
import backend.ride_offer.exceptions.InvalidRideOfferStateException;
import backend.ride_request.RideRequest;
import backend.ride_request.RideRequestRepository;
import backend.shared.dto.IdResponseDto;
import backend.user.User;
import jakarta.persistence.EntityNotFoundException;
import lombok.AllArgsConstructor;

@Service 
@AllArgsConstructor 
public class RideBookingService {
    private final RideBookingRepository rideBookingRepository;
    private final RideOfferRepository rideOfferRepository;
    private final RideRequestRepository rideRequestRepository;
    private final NotificationService notificationService;

    public List<RideBookingDto> getMyBookings(RideListStatus status, User user) {
        List<RideBooking> bookings = status == RideListStatus.CLOSED
            ? rideBookingRepository.findClosedByPassenger(user)
            : rideBookingRepository.findOpenByPassenger(user);

        return bookings.stream().map(RideBookingDto::new).toList();
    }

    public List<RideBookingDto> getForOffer(Long rideOfferId, StatusBooking status, User user) {
        RideOffer rideOffer = rideOfferRepository.findById(rideOfferId)
            .orElseThrow(EntityNotFoundException::new);

        boolean canSeeAccepted = canSeeAccepted(rideOffer, user);

        if (status == StatusBooking.ACCEPTED && !canSeeAccepted) {
            return List.of();
        }

        List<RideBooking> bookings;
        if (status != null) {
            bookings = rideBookingRepository.findByRideOfferAndStatus(rideOffer, status);
        } else if (canSeeAccepted) {
            bookings = rideBookingRepository.findByRideOffer(rideOffer);
        } else {
            bookings = rideBookingRepository.findByRideOfferAndStatusNot(rideOffer, StatusBooking.ACCEPTED);
        }

        return bookings
            .stream()
            .map(RideBookingDto::new)
            .toList();
    }

    public List<RideBookingDto> getForRequest(Long rideRequestId, StatusBooking status, User user) {
        RideRequest rideRequest = rideRequestRepository.findByIdAndRequester(rideRequestId, user)
            .orElseThrow(EntityNotFoundException::new);

        List<RideBooking> bookings = status == null
            ? rideBookingRepository.findByRideRequest(rideRequest)
            : rideBookingRepository.findByRideRequestAndStatus(rideRequest, status);

        return bookings
            .stream()
            .filter(booking -> booking.getRideOffer().getStatus() == StatusOffer.AVAILABLE)
            .map(RideBookingDto::new)
            .toList();
    } 

    @Transactional
    public IdResponseDto createForOffer(Long rideOfferId, User user) {
        RideOffer rideOffer = rideOfferRepository.findById(rideOfferId)
            .orElseThrow(EntityNotFoundException::new);

        if(rideOffer.getStatus() != StatusOffer.AVAILABLE){ 
            throw new InvalidRideOfferStateException();
        }
        if (rideOffer.getDriver().getId().equals(user.getId())) {
            throw new AccessDeniedException("Usuário não pode reservar sua própria oferta");
        }
        ensureNoExistingBooking(user, rideOffer);

        RideBooking rideBooking = new RideBooking();
        rideBooking.setPassenger(user);
        rideBooking.setRideOffer(rideOffer);
        rideBooking.setInitiatedBy(InitiatedBy.PASSENGER);

        rideBookingRepository.save(rideBooking);

        String message = user.getName() + " solicitou uma vaga na sua oferta do dia " +
                rideOffer.getDepartureDateTime().format(DateTimeFormatter.ofPattern("dd/MM"));
        CreateNotificationDto dto = new CreateNotificationDto("Vaga Solicitada", message, rideOffer);
        notificationService.create(dto, rideOffer.getDriver());

        return new IdResponseDto(rideBooking.getId());
    }

    @Transactional 
    public IdResponseDto createForRequest(Long rideRequestId, CreateRideBookingForRequestDto dto, User user) {
        RideOffer rideOffer = rideOfferRepository.findById(dto.rideOfferId())
            .orElseThrow(EntityNotFoundException::new);

        RideRequest rideRequest = rideRequestRepository.findById(rideRequestId)
            .orElseThrow(EntityNotFoundException::new);
        rideRequest.requireOpen();

        if (!rideOffer.getDriver().getId().equals(user.getId())) {
            throw new AccessDeniedException("Usuário só pode responder ao pedido com sua própria oferta");
        }
        if (rideOffer.getDriver().getId().equals(rideRequest.getRequester().getId())) {
            throw new AccessDeniedException("Usuário não pode responder ao seu próprio pedido");
        }
        if(rideOffer.getStatus() != StatusOffer.AVAILABLE){ 
            throw new InvalidRideOfferStateException();
        }
        ensureCompatible(rideRequest, rideOffer);
        ensureNoExistingBooking(rideRequest.getRequester(), rideOffer);

        RideBooking rideBooking = new RideBooking();
        rideBooking.setPassenger(rideRequest.getRequester());
        rideBooking.setRideOffer(rideOffer);
        rideBooking.setRideRequest(rideRequest);
        rideBooking.setInitiatedBy(InitiatedBy.DRIVER);

        rideBookingRepository.save(rideBooking);

        String message = user.getName() + " ofertou uma carona para seu pedido do dia " +
                rideRequest.getDesiredDepartureStart().format(DateTimeFormatter.ofPattern("dd/MM"));
        CreateNotificationDto notificationDto = new CreateNotificationDto("Carona Ofertada", message, rideOffer);
        notificationService.create(notificationDto, rideRequest.getRequester());

        return new IdResponseDto(rideBooking.getId());
    }

    @Transactional
    public void accept(Long bookingId, User user) {
        RideBooking rideBooking = getPendingBookingForAuthorizedUser(bookingId, user);
        RideOffer rideOffer = rideBooking.getRideOffer();

        rideOffer.occupySeat();
        rideBooking.accept();

        if (rideBooking.getRideRequest() != null) {
            RideRequest rideRequest = rideBooking.getRideRequest();
            rideRequest.accept();
            cancelPendingByRequest(rideRequest);
        }

        boolean initiatedByDriver = rideBooking.getInitiatedBy() == InitiatedBy.DRIVER;

        User receiver = initiatedByDriver ? rideOffer.getDriver()
                : rideBooking.getPassenger();
        String content = initiatedByDriver ? " aceitou a oferta de carona do dia "
                : " aceitou a solicitação para participar da carona do dia ";

        String message = user.getName() + content +
                rideOffer.getDepartureDateTime().format(DateTimeFormatter.ofPattern("dd/MM"));
        CreateNotificationDto dto = new CreateNotificationDto("Solicitação Aceita", message, rideOffer);
        notificationService.create(dto, receiver);
    }

    @Transactional 
    public void reject(Long bookingId, User user) {
        RideBooking rideBooking = getPendingBookingForAuthorizedUser(bookingId, user);
        rideBooking.reject();

        RideOffer rideOffer = rideBooking.getRideOffer();
        boolean initiatedByDriver = rideBooking.getInitiatedBy() == InitiatedBy.DRIVER;

        User receiver = initiatedByDriver ? rideOffer.getDriver()
                : rideBooking.getPassenger();
        String content = initiatedByDriver ? " recusou a oferta de carona do dia "
                : " recusou a solicitação para participar da carona do dia ";

        String message = user.getName() + content +
                rideOffer.getDepartureDateTime().format(DateTimeFormatter.ofPattern("dd/MM"));
        CreateNotificationDto dto = new CreateNotificationDto("Solicitação Recusada", message, rideOffer);
        notificationService.create(dto, receiver);
    }

    @Transactional
    public void cancel(Long bookingId, User user) {
        RideBooking booking = rideBookingRepository.findById(bookingId)
            .orElseThrow(EntityNotFoundException::new);

        if (!booking.getPassenger().getId().equals(user.getId())) {
            throw new AccessDeniedException("Você não pode cancelar esta reserva");
        }

        RideOffer rideOffer = booking.getRideOffer();

        boolean hadSeat = booking.getStatus() == StatusBooking.ACCEPTED;
        booking.cancel();
        if (hadSeat) {
            rideOffer.releaseSeat();

            String message = user.getName() + " saiu da sua carona do dia " +
                    rideOffer.getDepartureDateTime().format(DateTimeFormatter.ofPattern("dd/MM"));
            CreateNotificationDto dto = new CreateNotificationDto("Saída da Carona", message, rideOffer);
            notificationService.create(dto, rideOffer.getDriver());
        }
    }

    @Transactional
    public void cancelPendingByOffer(Long rideOfferId) {
        rideBookingRepository
            .findByRideOfferIdAndStatusIn(rideOfferId, List.of(StatusBooking.PENDING))
            .forEach(RideBooking::cancel);
    }

    @Transactional
    public void cancelPendingByRequest(RideRequest rideRequest) {
        rideBookingRepository
            .findByRideRequestAndStatus(rideRequest, StatusBooking.PENDING)
            .forEach(RideBooking::cancel);
    }

    private RideBooking getPendingBookingForAuthorizedUser(Long bookingId, User user) {
        RideBooking rideBooking = rideBookingRepository.findById(bookingId)
            .orElseThrow(EntityNotFoundException::new);

        if (rideBooking.getStatus() != StatusBooking.PENDING) {
            throw new InvalidRideBookingStateException();
        }

        if (!isAuthorized(rideBooking, user)) {
            throw new AccessDeniedException("Usuário não pode alterar esta reserva");
        }

        return rideBooking;
    }

    private void ensureNoExistingBooking(User passenger, RideOffer rideOffer) {
        if (rideBookingRepository.existsByPassengerAndRideOfferAndStatusIn(
            passenger,
            rideOffer,
            List.of(StatusBooking.PENDING, StatusBooking.ACCEPTED)
        )) {
            throw new DuplicateRideBookingException();
        }
    }

    private void ensureCompatible(RideRequest rideRequest, RideOffer rideOffer) {
        if (rideOffer.getDepartureDateTime().isBefore(rideRequest.getDesiredDepartureStart())
            || rideOffer.getDepartureDateTime().isAfter(rideRequest.getDesiredDepartureEnd())) {
            throw new IncompatibleRideBookingException();
        }
    }

    private boolean isAuthorized(RideBooking rideBooking, User user) {
        return switch (rideBooking.getInitiatedBy()) {
            case DRIVER -> rideBooking.getPassenger().getId().equals(user.getId());
            case PASSENGER -> rideBooking.getRideOffer().getDriver().getId().equals(user.getId());
        };
    }

    private boolean canSeeAccepted(RideOffer rideOffer, User currentUser) {
        return rideOffer.getDriver().getId().equals(currentUser.getId())
                || rideBookingRepository.existsByPassengerAndRideOfferAndStatusIn(
                currentUser, rideOffer, List.of(StatusBooking.ACCEPTED));
    }
}
