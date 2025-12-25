package ma.archi.eventplatform.service.impl;

import ma.archi.eventplatform.dto.AdminStatsDto;
import ma.archi.eventplatform.entity.enums.PaymentStatus;
import ma.archi.eventplatform.entity.enums.ReservationStatus;
import ma.archi.eventplatform.repository.EventRepository;
import ma.archi.eventplatform.repository.PaymentRepository;
import ma.archi.eventplatform.repository.ReservationRepository;
import ma.archi.eventplatform.service.AdminStatsService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AdminStatsServiceImpl implements AdminStatsService {

    private final EventRepository eventRepository;
    private final ReservationRepository reservationRepository;
    private final PaymentRepository paymentRepository;

    public AdminStatsServiceImpl(EventRepository eventRepository,
                                 ReservationRepository reservationRepository,
                                 PaymentRepository paymentRepository) {
        this.eventRepository = eventRepository;
        this.reservationRepository = reservationRepository;
        this.paymentRepository = paymentRepository;
    }

    @Override
    public AdminStatsDto getGlobalStats() {

        long totalEvents = eventRepository.count();

        long totalTicketsSold = reservationRepository.findAll().stream()
                .filter(r -> r.getStatus() == ReservationStatus.CONFIRMED)
                .mapToLong(r -> r.getNumberOfTickets() == null ? 0 : r.getNumberOfTickets())
                .sum();

        double totalRevenue = paymentRepository.findAll().stream()
                .filter(p -> p.getStatus() == PaymentStatus.SUCCESS)
                .mapToDouble(p -> p.getAmount() == null ? 0.0 : p.getAmount())
                .sum();

        return AdminStatsDto.builder()
                .totalEvents(totalEvents)
                .totalTicketsSold(totalTicketsSold)
                .totalRevenue(totalRevenue)
                .build();
    }
}
