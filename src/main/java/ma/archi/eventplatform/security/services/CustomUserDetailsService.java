package ma.archi.eventplatform.security.services;

import ma.archi.eventplatform.entity.User;
import ma.archi.eventplatform.repository.UserRepository;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));

        List<GrantedAuthority> authorities = user.getRoles() == null
                ? Collections.emptyList()
                : user.getRoles().stream()
                        // name = "ROLE_USER" / "ROLE_ORGANIZER" / "ROLE_ADMIN"
                        .filter(Objects::nonNull)
                        .map(role -> {
                            String name = role.getName().toUpperCase();
                            if (!name.startsWith("ROLE_")) {
                                name = "ROLE_" + name;
                            }
                            return new SimpleGrantedAuthority(name);
                        })
                        .collect(Collectors.toList());

        return org.springframework.security.core.userdetails.User
                .withUsername(user.getUsername())
                .password(user.getPassword()) // déjà encodé en BCrypt
                .authorities(authorities)
                .accountExpired(false)
                .accountLocked(false)
                .credentialsExpired(false)
                .disabled(false)
                .build();
    }
}
