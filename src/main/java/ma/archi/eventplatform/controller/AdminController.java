package ma.archi.eventplatform.controller;

import ma.archi.eventplatform.dto.AdminStatsDto;
import ma.archi.eventplatform.entity.Reservation;
import ma.archi.eventplatform.repository.ReservationRepository;
import ma.archi.eventplatform.repository.UserRepository;
import ma.archi.eventplatform.service.AdminStatsService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminStatsService adminStatsService;
    private final UserRepository userRepository;
    private final ReservationRepository reservationRepository;

    public AdminController(AdminStatsService adminStatsService,
                           UserRepository userRepository,
                           ReservationRepository reservationRepository) {
        this.adminStatsService = adminStatsService;
        this.userRepository = userRepository;
        this.reservationRepository = reservationRepository;
    }

    @GetMapping("/stats")
    public ResponseEntity<AdminStatsDto> getStats() {
        return ResponseEntity.ok(adminStatsService.getGlobalStats());
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserRow>> getUsers() {
        List<UserRow> rows = userRepository.findAll().stream().map(u ->
                new UserRow(
                        u.getId(),
                        u.getUsername(),
                        u.getEmail(),
                        u.getRoles().stream().map(r -> r.getName()).toList()
                )
        ).toList();
        return ResponseEntity.ok(rows);
    }

    @GetMapping("/reservations")
    public ResponseEntity<List<ReservationRow>> getReservations() {
        List<ReservationRow> rows = reservationRepository.findAll().stream().map(r ->
                new ReservationRow(
                        r.getId(),
                        r.getUser() != null ? r.getUser().getUsername() : null,
                        r.getEvent() != null ? r.getEvent().getTitle() : null,
                        r.getNumberOfTickets(),
                        r.getStatus() != null ? r.getStatus().name() : null,
                        r.getCreatedAt() != null ? r.getCreatedAt().toString() : null
                )
        ).toList();
        return ResponseEntity.ok(rows);
    }

    @GetMapping("/reservations/export")
    public ResponseEntity<byte[]> exportReservationsCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("id,user,event,tickets,status,createdAt\n");

        for (Reservation r : reservationRepository.findAll()) {
            sb.append(r.getId()).append(",")
                    .append(escape(r.getUser() != null ? r.getUser().getUsername() : "")).append(",")
                    .append(escape(r.getEvent() != null ? r.getEvent().getTitle() : "")).append(",")
                    .append(r.getNumberOfTickets() != null ? r.getNumberOfTickets() : 0).append(",")
                    .append(r.getStatus() != null ? r.getStatus().name() : "").append(",")
                    .append(r.getCreatedAt() != null ? r.getCreatedAt() : "").append("\n");
        }

        byte[] bytes = sb.toString().getBytes(StandardCharsets.UTF_8);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, "text/csv; charset=UTF-8")
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"reservations.csv\"")
                .body(bytes);
    }

    private String escape(String s) {
        if (s == null) return "\"\"";
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }

    public record UserRow(Long id, String username, String email, List<String> roles) {}
    public record ReservationRow(Long id, String user, String event, Integer tickets, String status, String createdAt) {}
}
