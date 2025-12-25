package ma.archi.eventplatform.repository;

import ma.archi.eventplatform.entity.Event;
import ma.archi.eventplatform.entity.Reservation;
import ma.archi.eventplatform.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    List<Reservation> findByUser(User user);

    List<Reservation> findByEvent(Event event);

    Optional<Reservation> findByUserAndEvent(User user, Event event);
}
