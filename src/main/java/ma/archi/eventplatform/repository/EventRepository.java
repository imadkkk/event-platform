package ma.archi.eventplatform.repository;

import ma.archi.eventplatform.entity.Event;
import ma.archi.eventplatform.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface EventRepository extends JpaRepository<Event, Long> {

    List<Event> findByOrganizer(User organizer);

    List<Event> findByEventDateTimeAfter(LocalDateTime dateTime);

    // optionnel utile parfois
    List<Event> findByOrganizer_Id(Long organizerId);
}
