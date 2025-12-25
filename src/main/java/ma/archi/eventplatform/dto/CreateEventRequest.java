package ma.archi.eventplatform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateEventRequest {

    @NotBlank
    private String title;

    private String description;

    @NotNull
    private LocalDateTime eventDate;

    @NotNull
    private Integer totalTickets;

    @NotNull
    private Double pricePerTicket;

    private List<String> participants;
}
