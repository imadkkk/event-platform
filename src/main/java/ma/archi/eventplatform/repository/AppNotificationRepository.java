package ma.archi.eventplatform.repository;

import ma.archi.eventplatform.entity.AppNotification;
import ma.archi.eventplatform.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AppNotificationRepository extends JpaRepository<AppNotification, Long> {

    List<AppNotification> findByUserOrderByCreatedAtDesc(User user);

    long countByUserAndReadFalse(User user);
}
