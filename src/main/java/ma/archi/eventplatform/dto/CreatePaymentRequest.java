package ma.archi.eventplatform.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreatePaymentRequest {

    @NotNull(message = "reservationId is required")
    private Long reservationId;
}
