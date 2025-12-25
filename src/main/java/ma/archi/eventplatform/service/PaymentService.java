package ma.archi.eventplatform.service;

import ma.archi.eventplatform.dto.PaymentDto;

import java.util.List;

public interface PaymentService {

    // ✅ compat (ton ancien code)
    PaymentDto createPayment(Long reservationId);

    // ✅ nouveau: simulation SUCCESS/FAILED
    PaymentDto createPayment(Long reservationId, String forceStatus, Double successProbability);

    List<PaymentDto> getPaymentsForCurrentUser();

    PaymentDto getPaymentForReservation(Long reservationId);
}
