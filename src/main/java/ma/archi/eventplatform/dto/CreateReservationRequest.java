package ma.archi.eventplatform.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateReservationRequest {

    @NotNull(message = "eventId is required")
    private Long eventId;

    @NotNull(message = "numberOfTickets is required")
    @Min(value = 1, message = "numberOfTickets must be >= 1")
    @Max(value = 4, message = "numberOfTickets must be <= 4")
    private Integer numberOfTickets;
}
