package ma.archi.eventplatform.config;

import ma.archi.eventplatform.entity.Event;
import ma.archi.eventplatform.entity.Role;
import ma.archi.eventplatform.entity.User;
import ma.archi.eventplatform.repository.EventRepository;
import ma.archi.eventplatform.repository.RoleRepository;
import ma.archi.eventplatform.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Set;

@Component
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(RoleRepository roleRepository,
                           UserRepository userRepository,
                           EventRepository eventRepository,
                           PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {

        // 1) Roles
        Role roleUser = roleRepository.findByName("ROLE_USER")
                .orElseGet(() -> roleRepository.save(new Role(null, "ROLE_USER")));
        Role roleOrganizer = roleRepository.findByName("ROLE_ORGANIZER")
                .orElseGet(() -> roleRepository.save(new Role(null, "ROLE_ORGANIZER")));
        Role roleAdmin = roleRepository.findByName("ROLE_ADMIN")
                .orElseGet(() -> roleRepository.save(new Role(null, "ROLE_ADMIN")));

        // 2) Admin
        User admin = userRepository.findByUsername("admin").orElse(null);
        if (admin == null) {
            admin = new User();
            admin.setUsername("admin");
            admin.setEmail("admin@eventvision.com");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setRoles(Set.of(roleAdmin));
            userRepository.save(admin);
        }

        // 3) Organizer
        User organizer = userRepository.findByUsername("organizer").orElse(null);
        if (organizer == null) {
            organizer = new User();
            organizer.setUsername("organizer");
            organizer.setEmail("organizer@eventvision.com");
            organizer.setPassword(passwordEncoder.encode("org123"));
            organizer.setRoles(Set.of(roleOrganizer));
            userRepository.save(organizer);
        }

        // 4) Seed events (si vide)
        if (eventRepository.count() == 0) {
            eventRepository.save(Event.builder()
                    .title("Concert : Weeknd Tribute")
                    .description("Concert live - ambiance incroyable.")
                    .type("CONCERT")
                    .eventDateTime(LocalDateTime.now().plusDays(7))
                    .location("Casablanca")
                    .totalTickets(120)
                    .pricePerTicket(150.0)
                    .organizer(organizer)
                    .build());

            eventRepository.save(Event.builder()
                    .title("Match : FAR vs WAC")
                    .description("Derby marocain.")
                    .type("FOOTBALL")
                    .eventDateTime(LocalDateTime.now().plusDays(14))
                    .location("Rabat")
                    .totalTickets(300)
                    .pricePerTicket(80.0)
                    .organizer(organizer)
                    .build());

            eventRepository.save(Event.builder()
                    .title("Conférence : IA & Cloud")
                    .description("Talk + networking.")
                    .type("CONFERENCE")
                    .eventDateTime(LocalDateTime.now().plusDays(3))
                    .location("ENSIAS")
                    .totalTickets(60)
                    .pricePerTicket(0.0)
                    .organizer(organizer)
                    .build());
        }
    }
}
