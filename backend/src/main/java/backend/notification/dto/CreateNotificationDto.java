package backend.notification.dto;

import backend.ride_offer.RideOffer;

public record CreateNotificationDto(
    String title,
    String message,
    RideOffer rideOffer
) {
}
