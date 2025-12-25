package ma.archi.eventplatform.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class PaymentDto {

    private Long id;

    private Long reservationId;
    private Long eventId;
    private String eventTitle;

    private Integer numberOfTickets;

    private Double amount;
    private String status; // SUCCESS / FAILED
    private LocalDateTime paymentDate;
}
