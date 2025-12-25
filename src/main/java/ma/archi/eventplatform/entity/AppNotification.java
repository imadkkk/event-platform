package ma.archi.eventplatform.entity;

import jakarta.persistence.*;
import lombok.*;
import ma.archi.eventplatform.entity.enums.NotificationChannel;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AppNotification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NotificationChannel channel; // IN_APP / EMAIL / SMS

    @Column(nullable = false)
    private String type; // e.g. RESERVATION_CREATED, PAYMENT_SUCCESS...

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 2000)
    private String message;

    @Column(name = "is_read", nullable = false)
    private boolean read;

    private String link;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;
}
