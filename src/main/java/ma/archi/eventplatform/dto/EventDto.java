package ma.archi.eventplatform.dto;

import lombok.*;

import java.time.LocalDateTime;
import java.util.Set;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventDto {

    private Long id;

    private String title;
    private String description;
    private String type;

    private LocalDateTime eventDateTime;
    private String location;

    private Integer totalTickets;
    private Double pricePerTicket;

    // ✅ owner id (créateur)
    private Long organizerId;

    // ✅ Affichage frontend (créateur)
    private String organizerUsername;
    private Set<String> organizerRoles;

    // ✅ Ce que tu veux pour le match
    private String organizerName; // ex: FIFA / FRMF
    private String league;        // ex: Botola Pro

    private Set<String> participants;
}
