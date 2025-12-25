package ma.archi.eventplatform.controller;

import ma.archi.eventplatform.dto.AppNotificationDto;
import ma.archi.eventplatform.service.InAppNotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final InAppNotificationService inAppNotificationService;

    public NotificationController(InAppNotificationService inAppNotificationService) {
        this.inAppNotificationService = inAppNotificationService;
    }

    @GetMapping("/my")
    public ResponseEntity<List<AppNotificationDto>> myNotifications() {
        return ResponseEntity.ok(inAppNotificationService.myNotifications());
    }

    @GetMapping("/my/unread-count")
    public ResponseEntity<Long> myUnreadCount() {
        return ResponseEntity.ok(inAppNotificationService.myUnreadCount());
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable Long id) {
        inAppNotificationService.markAsRead(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/my/read-all")
    public ResponseEntity<Void> markAllAsRead() {
        inAppNotificationService.markAllAsRead();
        return ResponseEntity.noContent().build();
    }
}
