package ma.archi.eventplatform.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class AppNotificationDto {
    private Long id;
    private String type;
    private String title;
    private String message;
    private LocalDateTime createdAt;
    private boolean read;
    private String link;
}
