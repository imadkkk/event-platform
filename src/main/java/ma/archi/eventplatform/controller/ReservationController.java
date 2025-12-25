package ma.archi.eventplatform.controller;

import jakarta.validation.Valid;
import ma.archi.eventplatform.dto.CreateReservationRequest;
import ma.archi.eventplatform.dto.ReservationDto;
import ma.archi.eventplatform.service.ReservationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @PostMapping
    public ResponseEntity<ReservationDto> createReservation(@Valid @RequestBody CreateReservationRequest request) {
        ReservationDto reservation = reservationService.createReservation(
                request.getEventId(),
                request.getNumberOfTickets()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(reservation);
    }

    @GetMapping("/my")
    public ResponseEntity<List<ReservationDto>> getMyReservations() {
        return ResponseEntity.ok(reservationService.getReservationsForCurrentUser());
    }

    @GetMapping("/event/{eventId}")
    public ResponseEntity<List<ReservationDto>> getReservationsForEvent(@PathVariable Long eventId) {
        return ResponseEntity.ok(reservationService.getReservationsForEvent(eventId));
    }

    // ✅ USER only: cancel reservation
    @PostMapping("/{id}/cancel")
    public ResponseEntity<ReservationDto> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.cancelReservation(id));
    }
}
