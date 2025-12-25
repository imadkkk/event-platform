package ma.archi.eventplatform.service.impl;

import ma.archi.eventplatform.dto.ReservationDto;
import ma.archi.eventplatform.entity.Event;
import ma.archi.eventplatform.entity.Reservation;
import ma.archi.eventplatform.entity.User;
import ma.archi.eventplatform.entity.enums.ReservationStatus;
import ma.archi.eventplatform.exception.ResourceNotFoundException;
import ma.archi.eventplatform.repository.EventRepository;
import ma.archi.eventplatform.repository.ReservationRepository;
import ma.archi.eventplatform.repository.UserRepository;
import ma.archi.eventplatform.service.InAppNotificationService;
import ma.archi.eventplatform.service.ReservationService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@Transactional
public class ReservationServiceImpl implements ReservationService {

    private final ReservationRepository reservationRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final InAppNotificationService inAppNotificationService;

    public ReservationServiceImpl(
            ReservationRepository reservationRepository,
            EventRepository eventRepository,
            UserRepository userRepository,
            InAppNotificationService inAppNotificationService) {
        this.reservationRepository = reservationRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.inAppNotificationService = inAppNotificationService;
    }

    @Override
    public ReservationDto createReservation(Long eventId, int numberOfTickets) {
        ensureUserOnly();

        if (eventId == null)
            throw new IllegalArgumentException("eventId is required");
        if (numberOfTickets <= 0)
            throw new IllegalArgumentException("numberOfTickets must be >= 1");
        if (numberOfTickets > 4)
            throw new IllegalArgumentException("Max 4 tickets per event");

        User currentUser = getCurrentUser();

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id " + eventId));

        int availableTickets = event.getTotalTickets() != null ? event.getTotalTickets() : 0;
        if (availableTickets <= 0)
            throw new IllegalArgumentException("No tickets available");
        if (numberOfTickets > availableTickets)
            throw new IllegalArgumentException("Not enough tickets available");

        Reservation existing = reservationRepository.findByUserAndEvent(currentUser, event).orElse(null);

        int alreadyReserved = (existing != null && existing.getNumberOfTickets() != null)
                ? existing.getNumberOfTickets()
                : 0;

        if (alreadyReserved + numberOfTickets > 4) {
            throw new IllegalArgumentException("Max 4 tickets per user per event");
        }

        // ✅ decrement available tickets
        event.setTotalTickets(availableTickets - numberOfTickets);

        Reservation reservation;
        if (existing == null) {
            reservation = Reservation.builder()
                    .numberOfTickets(numberOfTickets)
                    .status(ReservationStatus.PENDING)
                    .createdAt(LocalDateTime.now())
                    .user(currentUser)
                    .event(event)
                    .build();
        } else {
            // ✅ if existing is CANCELLED, allow re-reserve by switching back to PENDING
            reservation = existing;
            reservation.setNumberOfTickets(alreadyReserved + numberOfTickets);
            reservation.setStatus(ReservationStatus.PENDING);
            if (reservation.getCreatedAt() == null)
                reservation.setCreatedAt(LocalDateTime.now());
        }

        // ✅ save event + reservation (safe)
        eventRepository.save(event);
        Reservation saved = reservationRepository.save(reservation);

        safeInAppOnReservationCreated(currentUser, event, saved);
        notifyOrganizerAndAdminsOnReservation(event, saved, "CREATED");

        return mapToDto(saved);
    }

    @Override
    public ReservationDto cancelReservation(Long reservationId) {
        ensureUserOnly();

        if (reservationId == null)
            throw new IllegalArgumentException("reservationId is required");

        User currentUser = getCurrentUser();

        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found with id " + reservationId));

        if (reservation.getUser() == null || reservation.getUser().getId() == null
                || !Objects.equals(reservation.getUser().getId(), currentUser.getId())) {
            throw new SecurityException("You are not allowed to cancel this reservation");
        }

        // ✅ ONLY BEFORE PAYMENT => PENDING ONLY
        if (reservation.getStatus() != ReservationStatus.PENDING) {
            throw new IllegalArgumentException("You can cancel only before payment (PENDING only)");
        }

        // ✅ BLOCK cancel if payment exists (extra safety)
        if (reservation.getPayment() != null) {
            throw new IllegalArgumentException("Cannot cancel after payment");
        }

        Event event = reservation.getEvent();
        if (event != null) {
            int toReturn = reservation.getNumberOfTickets() != null ? reservation.getNumberOfTickets() : 0;
            int currentAvailable = event.getTotalTickets() != null ? event.getTotalTickets() : 0;
            event.setTotalTickets(currentAvailable + Math.max(toReturn, 0));
            eventRepository.save(event);
        }

        reservation.setStatus(ReservationStatus.CANCELLED);
        Reservation saved = reservationRepository.save(reservation);

        safeInAppOnReservationCancelled(currentUser, saved);
        notifyOrganizerAndAdminsOnReservation(event, saved, "CANCELLED");

        return mapToDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReservationDto> getReservationsForCurrentUser() {
        ensureUserOnly();
        User currentUser = getCurrentUser();
        return reservationRepository.findByUser(currentUser)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReservationDto> getReservationsForEvent(Long eventId) {
        if (eventId == null)
            throw new IllegalArgumentException("eventId is required");

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));

        ensureOrganizerOrAdmin(event);

        return reservationRepository.findByEvent(event)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    // ---------- Notifications (best effort) ----------

    private void safeInAppOnReservationCreated(User user, Event event, Reservation reservation) {
        try {
            String eventTitle = (event != null && event.getTitle() != null) ? event.getTitle() : "Event";
            inAppNotificationService.notify(
                    user,
                    "RESERVATION_CREATED",
                    "✅ Réservation créée",
                    "Événement: " + eventTitle
                            + " | Tickets: " + reservation.getNumberOfTickets()
                            + " | Status: " + reservation.getStatus(),
                    "/my-reservations");
        } catch (Exception e) {
            System.out.println("[NOTIF][INAPP][FALLBACK] " + e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    private void safeInAppOnReservationCancelled(User user, Reservation reservation) {
        try {
            String eventTitle = (reservation != null && reservation.getEvent() != null
                    && reservation.getEvent().getTitle() != null)
                            ? reservation.getEvent().getTitle()
                            : "Event";

            inAppNotificationService.notify(
                    user,
                    "RESERVATION_CANCELLED",
                    "❌ Réservation annulée",
                    "Événement: " + eventTitle
                            + " | Tickets: " + reservation.getNumberOfTickets()
                            + " | Status: " + reservation.getStatus(),
                    "/my-reservations");
        } catch (Exception e) {
            System.out.println("[NOTIF][INAPP][FALLBACK] " + e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    private void notifyOrganizerAndAdminsOnReservation(Event event, Reservation res, String action) {
        try {
            String act = (action == null ? "INFO" : action.trim().toUpperCase());
            String eventTitle = event != null ? event.getTitle() : "Event";
            String who = (res != null && res.getUser() != null) ? res.getUser().getUsername() : "user";

            String msg = "Action: " + act
                    + " | User: " + who
                    + " | Event: " + eventTitle
                    + " | Tickets: " + (res != null ? res.getNumberOfTickets() : null)
                    + " | Status: " + (res != null ? res.getStatus() : null);

            String title = act.equals("CREATED") ? "🎟️ Nouvelle réservation"
                    : act.equals("CANCELLED") ? "❌ Réservation annulée" : "📌 Reservation";

            // organizer(owner)
            if (event != null && event.getOrganizer() != null) {
                inAppNotificationService.notify(
                        event.getOrganizer(),
                        "RESERVATION_" + act,
                        title,
                        msg,
                        "/events/" + (event.getId() != null ? event.getId() : ""));
            }

            // admins
            List<User> admins = userRepository.findAll().stream()
                    .filter(u -> u.getRoles() != null
                            && u.getRoles().stream().anyMatch(r -> "ROLE_ADMIN".equals(r.getName())))
                    .toList();

            for (User admin : admins) {
                inAppNotificationService.notify(
                        admin,
                        "RESERVATION_" + act,
                        "🛡️ " + title,
                        msg,
                        "/admin");
            }
        } catch (Exception e) {
            System.out.println("[NOTIF][ADMIN/ORG][FALLBACK] " + e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    // ---------- Sécurité ----------

    private void ensureUserOnly() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            throw new SecurityException("Unauthorized");
        }

        boolean hasUser = auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(a -> Objects.equals(a, "ROLE_USER"));

        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> Objects.equals(a.getAuthority(), "ROLE_ADMIN"));

        boolean isOrganizer = auth.getAuthorities().stream()
                .anyMatch(a -> Objects.equals(a.getAuthority(), "ROLE_ORGANIZER"));

        if (!hasUser || isAdmin || isOrganizer) {
            throw new SecurityException("Only users can reserve/cancel tickets");
        }
    }

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            throw new SecurityException("Unauthorized");
        }

        return userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    private void ensureOrganizerOrAdmin(Event event) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            throw new SecurityException("Unauthorized");
        }

        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> Objects.equals(a.getAuthority(), "ROLE_ADMIN"));

        User currentUser = getCurrentUser();

        if (!isAdmin) {
            if (event == null || event.getOrganizer() == null || event.getOrganizer().getId() == null
                    || !Objects.equals(event.getOrganizer().getId(), currentUser.getId())) {
                throw new SecurityException("Access denied");
            }
        }
    }

    // ---------- Mapping ----------

    private ReservationDto mapToDto(Reservation reservation) {
        Event ev = reservation != null ? reservation.getEvent() : null;

        Long eventId = (ev != null ? ev.getId() : null);
        String eventTitle = (ev != null ? ev.getTitle() : null);

        Double unit = (ev != null && ev.getPricePerTicket() != null) ? ev.getPricePerTicket() : 0.0;
        int tickets = (reservation != null && reservation.getNumberOfTickets() != null)
                ? reservation.getNumberOfTickets()
                : 0;
        Double amount = tickets * unit;

        return ReservationDto.builder()
                .id(reservation.getId())
                .eventId(eventId)
                .eventTitle(eventTitle)
                .numberOfTickets(reservation.getNumberOfTickets())
                .status(reservation.getStatus() != null ? reservation.getStatus().name() : null)
                .createdAt(reservation.getCreatedAt())
                .amount(amount)
                .build();
    }
}
