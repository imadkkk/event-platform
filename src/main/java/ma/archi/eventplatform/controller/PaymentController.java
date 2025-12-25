package ma.archi.eventplatform.controller;

import jakarta.validation.Valid;
import ma.archi.eventplatform.dto.CreatePaymentRequest;
import ma.archi.eventplatform.dto.PaymentDto;
import ma.archi.eventplatform.service.PaymentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // ✅ COMPAT: ancien endpoint (body)
    @PostMapping
    public ResponseEntity<PaymentDto> createPayment(
            @Valid @RequestBody CreatePaymentRequest request,
            @RequestParam(required = false) String forceStatus,
            @RequestParam(required = false) Double successProbability
    ) {
        PaymentDto payment = paymentService.createPayment(request.getReservationId(), forceStatus, successProbability);
        return ResponseEntity.status(HttpStatus.CREATED).body(payment);
    }

    // ✅ FIX: endpoint attendu par ton frontend MyReservations.jsx
    @PostMapping("/{reservationId}/pay")
    public ResponseEntity<PaymentDto> payReservation(@PathVariable Long reservationId) {
        PaymentDto payment = paymentService.createPayment(reservationId);
        return ResponseEntity.ok(payment);
    }

    @GetMapping("/my")
    public ResponseEntity<List<PaymentDto>> myPayments() {
        return ResponseEntity.ok(paymentService.getPaymentsForCurrentUser());
    }

    @GetMapping("/reservation/{reservationId}")
    public ResponseEntity<PaymentDto> getPaymentForReservation(@PathVariable Long reservationId) {
        return ResponseEntity.ok(paymentService.getPaymentForReservation(reservationId));
    }
}
