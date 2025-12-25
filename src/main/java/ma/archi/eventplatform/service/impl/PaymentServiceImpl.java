package ma.archi.eventplatform.service.impl;

import ma.archi.eventplatform.dto.PaymentDto;
import ma.archi.eventplatform.entity.Event;
import ma.archi.eventplatform.entity.Payment;
import ma.archi.eventplatform.entity.Reservation;
import ma.archi.eventplatform.entity.User;
import ma.archi.eventplatform.entity.enums.PaymentStatus;
import ma.archi.eventplatform.entity.enums.ReservationStatus;
import ma.archi.eventplatform.exception.ResourceNotFoundException;
import ma.archi.eventplatform.repository.PaymentRepository;
import ma.archi.eventplatform.repository.ReservationRepository;
import ma.archi.eventplatform.repository.UserRepository;
import ma.archi.eventplatform.service.InAppNotificationService;
import ma.archi.eventplatform.service.PaymentService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import java.util.stream.Collectors;

@Service
@Transactional
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final ReservationRepository reservationRepository;
    private final UserRepository userRepository;
    private final InAppNotificationService inAppNotificationService;

    public PaymentServiceImpl(
            PaymentRepository paymentRepository,
            ReservationRepository reservationRepository,
            UserRepository userRepository,
            InAppNotificationService inAppNotificationService
    ) {
        this.paymentRepository = paymentRepository;
        this.reservationRepository = reservationRepository;
        this.userRepository = userRepository;
        this.inAppNotificationService = inAppNotificationService;
    }

    @Override
    public PaymentDto createPayment(Long reservationId) {
        return createPayment(reservationId, null, null);
    }

    @Override
    public PaymentDto createPayment(Long reservationId, String forceStatus, Double successProbability) {
        ensureUserOnly();

        if (reservationId == null) throw new IllegalArgumentException("reservationId is required");

        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found"));

        User currentUser = getCurrentUser();

        if (reservation.getUser() == null || reservation.getUser().getId() == null
                || !reservation.getUser().getId().equals(currentUser.getId())) {
            throw new SecurityException("Not allowed");
        }

        // ❌ payer une réservation annulée => interdit
        if (reservation.getStatus() == ReservationStatus.CANCELLED) {
            throw new IllegalArgumentException("Réservation annulée : paiement impossible");
        }

        Event event = reservation.getEvent();
        double unit = (event != null && event.getPricePerTicket() != null) ? event.getPricePerTicket() : 0.0;
        int tickets = (reservation.getNumberOfTickets() != null) ? reservation.getNumberOfTickets() : 0;
        double amount = tickets * unit;

        PaymentStatus newStatus = decideStatus(forceStatus, successProbability);

        // ✅ si un payment existe déjà => on le réutilise (retry)
        if (reservation.getPayment() != null) {
            Payment existing = reservation.getPayment();

            // ✅ si déjà SUCCESS => ne pas bloquer: on retourne le payment + on force CONFIRMED
            if (existing.getStatus() == PaymentStatus.SUCCESS) {
                if (reservation.getStatus() != ReservationStatus.CONFIRMED) {
                    reservation.setStatus(ReservationStatus.CONFIRMED);
                    reservationRepository.save(reservation);
                }
                return mapToDto(existing);
            }

            // ✅ retry : update du même payment
            existing.setAmount(amount);
            existing.setStatus(newStatus);
            existing.setPaymentDate(LocalDateTime.now());
            existing.setReservation(reservation);

            reservation.setPayment(existing);
            reservation.setStatus(newStatus == PaymentStatus.SUCCESS
                    ? ReservationStatus.CONFIRMED
                    : ReservationStatus.PENDING);

            paymentRepository.save(existing);
            reservationRepository.save(reservation);

            safeInAppOnPayment(currentUser, event, reservation, amount, newStatus);
            notifyOrganizerAndAdminsOnPayment(event, reservation, amount, newStatus);

            return mapToDto(existing);
        }

        // ✅ premier paiement (création)
        Payment payment = Payment.builder()
                .amount(amount)
                .status(newStatus)
                .paymentDate(LocalDateTime.now())
                .reservation(reservation)
                .build();

        reservation.setPayment(payment);
        reservation.setStatus(newStatus == PaymentStatus.SUCCESS
                ? ReservationStatus.CONFIRMED
                : ReservationStatus.PENDING);

        paymentRepository.save(payment);
        reservationRepository.save(reservation);

        safeInAppOnPayment(currentUser, event, reservation, amount, newStatus);
        notifyOrganizerAndAdminsOnPayment(event, reservation, amount, newStatus);

        return mapToDto(payment);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentDto> getPaymentsForCurrentUser() {
        ensureUserOnly();
        User currentUser = getCurrentUser();
        return paymentRepository.findByReservation_User(currentUser)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentDto getPaymentForReservation(Long reservationId) {
        ensureUserOnly();

        Reservation res = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found"));

        if (res.getUser() == null || res.getUser().getId() == null
                || !res.getUser().getId().equals(getCurrentUser().getId())) {
            throw new SecurityException("Not allowed");
        }

        // ✅ ici on prend le payment directement depuis reservation si existant
        if (res.getPayment() != null) {
            return mapToDto(res.getPayment());
        }

        throw new ResourceNotFoundException("Payment not found");
    }

    private void safeInAppOnPayment(User user, Event event, Reservation reservation,
                                    double amount, PaymentStatus status) {
        try {
            String eventTitle = (event != null && event.getTitle() != null) ? event.getTitle() : "Événement";
            String title = (status == PaymentStatus.SUCCESS) ? "💳 Paiement réussi" : "❌ Paiement échoué";

            inAppNotificationService.notify(
                    user,
                    "PAYMENT",
                    title,
                    "Événement: " + eventTitle
                            + " | Montant: " + amount
                            + " | Tickets: " + reservation.getNumberOfTickets()
                            + " | Statut: " + status,
                    "/my-reservations"
            );
        } catch (Exception e) {
            System.out.println("[NOTIF][INAPP][FALLBACK] " + e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    private void notifyOrganizerAndAdminsOnPayment(Event event, Reservation reservation, double amount, PaymentStatus status) {
        try {
            String eventTitle = event != null ? event.getTitle() : "Événement";
            String who = reservation.getUser() != null ? reservation.getUser().getUsername() : "user";

            String msg = "Utilisateur: " + who
                    + " | Événement: " + eventTitle
                    + " | Montant: " + amount
                    + " | Paiement: " + status
                    + " | Réservation: " + reservation.getStatus();

            // organizer(owner)
            if (event != null && event.getOrganizer() != null) {
                inAppNotificationService.notify(
                        event.getOrganizer(),
                        "PAYMENT_" + status.name(),
                        (status == PaymentStatus.SUCCESS ? "💰 Paiement réussi" : "⚠️ Paiement échoué"),
                        msg,
                        "/events/" + (event.getId() != null ? event.getId() : "")
                );
            }

            // admins
            List<User> admins = userRepository.findAll().stream()
                    .filter(u -> u.getRoles() != null && u.getRoles().stream().anyMatch(r -> "ROLE_ADMIN".equals(r.getName())))
                    .toList();

            for (User admin : admins) {
                inAppNotificationService.notify(
                        admin,
                        "PAYMENT_" + status.name(),
                        (status == PaymentStatus.SUCCESS ? "🛡️ Paiement réussi" : "🛡️ Paiement échoué"),
                        msg,
                        "/admin"
                );
            }
        } catch (Exception e) {
            System.out.println("[NOTIF][ADMIN/ORG][FALLBACK] " + e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    private PaymentStatus decideStatus(String forceStatus, Double successProbability) {
        if (forceStatus != null && !forceStatus.isBlank()) {
            try {
                return PaymentStatus.valueOf(forceStatus.trim().toUpperCase());
            } catch (Exception e) {
                throw new IllegalArgumentException("Invalid forceStatus: " + forceStatus);
            }
        }

        Random r = new Random();
        if (successProbability != null) {
            double p = Math.max(0.0, Math.min(1.0, successProbability));
            return r.nextDouble() < p ? PaymentStatus.SUCCESS : PaymentStatus.FAILED;
        }

        return r.nextDouble() < 0.8 ? PaymentStatus.SUCCESS : PaymentStatus.FAILED;
    }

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
            throw new SecurityException("Only users can pay");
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

    private PaymentDto mapToDto(Payment p) {
        Reservation r = p.getReservation();
        Event e = (r != null) ? r.getEvent() : null;

        return PaymentDto.builder()
                .id(p.getId())
                .reservationId(r != null ? r.getId() : null)
                .eventId(e != null ? e.getId() : null)
                .eventTitle(e != null ? e.getTitle() : null)
                .numberOfTickets(r != null ? r.getNumberOfTickets() : null)
                .amount(p.getAmount())
                .status(p.getStatus() != null ? p.getStatus().name() : null)
                .paymentDate(p.getPaymentDate())
                .build();
    }
}
