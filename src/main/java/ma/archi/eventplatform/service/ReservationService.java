package ma.archi.eventplatform.service;

import ma.archi.eventplatform.dto.ReservationDto;

import java.util.List;

public interface ReservationService {

    ReservationDto createReservation(Long eventId, int numberOfTickets);

    List<ReservationDto> getReservationsForCurrentUser();

    List<ReservationDto> getReservationsForEvent(Long eventId);

    ReservationDto cancelReservation(Long reservationId);
}
