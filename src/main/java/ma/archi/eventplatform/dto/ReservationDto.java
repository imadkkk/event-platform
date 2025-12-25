package ma.archi.eventplatform.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class ReservationDto {

    private Long id;

    private Long eventId;

    private String eventTitle;

    private Integer numberOfTickets;

    private String status; // PENDING / CONFIRMED / CANCELLED

    private LocalDateTime createdAt;

    // 💰 Montant total à payer (tickets × prix)
    private Double amount;
}
