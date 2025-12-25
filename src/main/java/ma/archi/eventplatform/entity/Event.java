package ma.archi.eventplatform.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "events")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(length = 2000)
    private String description;

    @Column(nullable = false)
    private String type; // "FOOTBALL", "CONCERT", "CONFERENCE"...

    @Column(nullable = false)
    private LocalDateTime eventDateTime;

    @Column(nullable = false)
    private String location;

    @Column(nullable = false)
    private Integer totalTickets; // tickets disponibles

    @Column(nullable = false)
    private Double pricePerTicket;

    // ✅ Le créateur / owner (pour permissions organizer/admin)
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "organizer_id")
    private User organizer;

    // ✅ Ce que tu veux afficher (FIFA/FRMF/UEFA etc.)
    @Column(name = "organizer_name")
    private String organizerName;

    // ✅ Ligue (Botola Pro, Champions League...)
    @Column(name = "league")
    private String league;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "event_participants", joinColumns = @JoinColumn(name = "event_id"))
    @Column(name = "participant", nullable = false)
    @Builder.Default
    private Set<String> participants = new LinkedHashSet<>();

    @OneToMany(mappedBy = "event")
    @Builder.Default
    private Set<Reservation> reservations = new HashSet<>();
}
