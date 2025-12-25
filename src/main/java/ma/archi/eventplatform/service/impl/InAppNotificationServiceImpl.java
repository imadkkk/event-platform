package ma.archi.eventplatform.service.impl;

import ma.archi.eventplatform.dto.AppNotificationDto;
import ma.archi.eventplatform.entity.AppNotification;
import ma.archi.eventplatform.entity.User;
import ma.archi.eventplatform.entity.enums.NotificationChannel;
import ma.archi.eventplatform.repository.AppNotificationRepository;
import ma.archi.eventplatform.repository.UserRepository;
import ma.archi.eventplatform.service.InAppNotificationService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class InAppNotificationServiceImpl implements InAppNotificationService {

    private final AppNotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public InAppNotificationServiceImpl(AppNotificationRepository notificationRepository,
                                        UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Override
    public void notify(User user, String type, String title, String message, String link) {
        if (user == null) return;

        AppNotification n = AppNotification.builder()
                .user(user)
                .channel(NotificationChannel.IN_APP) // ✅ FIX IMPORTANT
                .type(type != null ? type : "INFO")
                .title(title != null ? title : "Notification")
                .message(message != null ? message : "")
                .createdAt(LocalDateTime.now())
                .read(false)
                .link(link)
                .build();

        notificationRepository.save(n);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AppNotificationDto> myNotifications() {
        User me = getCurrentUser();
        return notificationRepository.findByUserOrderByCreatedAtDesc(me)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long myUnreadCount() {
        User me = getCurrentUser();
        return notificationRepository.countByUserAndReadFalse(me);
    }

    @Override
    public void markAsRead(Long id) {
        if (id == null) throw new IllegalArgumentException("id is required");
        User me = getCurrentUser();

        AppNotification n = notificationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found: " + id));

        if (n.getUser() == null || n.getUser().getId() == null || !n.getUser().getId().equals(me.getId())) {
            throw new SecurityException("Access denied");
        }

        n.setRead(true);
        notificationRepository.save(n);
    }

    @Override
    public void markAllAsRead() {
        User me = getCurrentUser();
        List<AppNotification> list = notificationRepository.findByUserOrderByCreatedAtDesc(me);
        for (AppNotification n : list) n.setRead(true);
        notificationRepository.saveAll(list);
    }

    // ---- helpers ----

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            throw new SecurityException("Unauthorized");
        }
        return userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    private AppNotificationDto toDto(AppNotification n) {
        return AppNotificationDto.builder()
                .id(n.getId())
                .type(n.getType())
                .title(n.getTitle())
                .message(n.getMessage())
                .createdAt(n.getCreatedAt())
                .read(n.isRead())
                .link(n.getLink())
                .build();
    }
}
