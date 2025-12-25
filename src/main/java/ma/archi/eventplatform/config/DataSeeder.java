package ma.archi.eventplatform.config;

import ma.archi.eventplatform.entity.Role;
import ma.archi.eventplatform.entity.User;
import ma.archi.eventplatform.repository.RoleRepository;
import ma.archi.eventplatform.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Set;

@Component
public class DataSeeder implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(RoleRepository roleRepository,
                      UserRepository userRepository,
                      PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        // 1) Roles
        Role roleUser = ensureRole("ROLE_USER");
        Role roleOrganizer = ensureRole("ROLE_ORGANIZER");
        Role roleAdmin = ensureRole("ROLE_ADMIN");

        // 2) Users (si déjà existants → on ne touche pas)
        ensureUser(
                "admin",
                "admin@eventvision.local",
                "admin123",
                Set.of(roleAdmin, roleOrganizer, roleUser)
        );

        ensureUser(
                "organizer",
                "organizer@eventvision.local",
                "org123",
                Set.of(roleOrganizer, roleUser)
        );

        ensureUser(
                "user",
                "user@eventvision.local",
                "user123",
                Set.of(roleUser)
        );
    }

    private Role ensureRole(String name) {
        return roleRepository.findByName(name).orElseGet(() -> {
            Role r = Role.builder().name(name).build();
            return roleRepository.save(r);
        });
    }

    private void ensureUser(String username, String email, String rawPassword, Set<Role> roles) {
        if (userRepository.existsByUsername(username) || userRepository.existsByEmail(email)) {
            return;
        }

        User u = User.builder()
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(rawPassword))
                .roles(roles)
                .build();

        userRepository.save(u);
    }
}
