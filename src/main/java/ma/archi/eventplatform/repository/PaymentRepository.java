package ma.archi.eventplatform.repository;

import ma.archi.eventplatform.entity.Payment;
import ma.archi.eventplatform.entity.Reservation;
import ma.archi.eventplatform.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByReservation(Reservation reservation);

    // ✅ requête propre pour "mes paiements"
    List<Payment> findByReservation_User(User user);
}
