package ma.archi.eventplatform.service;

import ma.archi.eventplatform.dto.AppNotificationDto;
import ma.archi.eventplatform.entity.User;

import java.util.List;

public interface InAppNotificationService {

    void notify(User user, String type, String title, String message, String link);

    List<AppNotificationDto> myNotifications();

    long myUnreadCount();

    void markAsRead(Long id);

    void markAllAsRead();
}
