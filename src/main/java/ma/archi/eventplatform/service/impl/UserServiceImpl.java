package ma.archi.eventplatform.service.impl;

import ma.archi.eventplatform.dto.RegisterRequest;
import ma.archi.eventplatform.entity.Role;
import ma.archi.eventplatform.entity.User;
import ma.archi.eventplatform.exception.ResourceNotFoundException;
import ma.archi.eventplatform.repository.RoleRepository;
import ma.archi.eventplatform.repository.UserRepository;
import ma.archi.eventplatform.service.UserService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.Objects;
import java.util.Set;

@Service
public class UserServiceImpl implements UserService {

    private static final Set<String> ALLOWED_REGISTER_ROLES = Set.of("USER", "ORGANIZER");

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public UserServiceImpl(UserRepository userRepository,
                           RoleRepository roleRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public User registerUser(RegisterRequest request) {

        if (request == null) {
            throw new IllegalArgumentException("Request body is required");
        }

        String username = safeTrim(request.getUsername());
        String email = safeTrim(request.getEmail());
        String password = safeTrim(request.getPassword());

        if (username.isEmpty()) throw new IllegalArgumentException("Username is required");
        if (email.isEmpty()) throw new IllegalArgumentException("Email is required");
        if (password.isEmpty()) throw new IllegalArgumentException("Password is required");

        if (userRepository.existsByUsername(username)) {
            throw new ConflictException("Username already taken");
        }
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("Email already used");
        }

        // ✅ role optionnel -> USER par défaut
        String roleValue = safeTrim(request.getRole());
        if (roleValue.isEmpty()) roleValue = "USER";

        roleValue = roleValue.toUpperCase();
        if (roleValue.startsWith("ROLE_")) {
            roleValue = roleValue.substring("ROLE_".length());
        }

        // ✅ sécurité: uniquement USER / ORGANIZER via /register
        if (!ALLOWED_REGISTER_ROLES.contains(roleValue)) {
            throw new IllegalArgumentException("Role not allowed: " + roleValue + " (allowed: USER, ORGANIZER)");
        }

        String roleName = "ROLE_" + roleValue;

        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new IllegalArgumentException("Role not found: " + roleName));

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setRoles(Collections.singleton(role));

        return userRepository.save(user);
    }

    @Override
    @Transactional(readOnly = true)
    public User findByUsername(String username) {
        String u = safeTrim(username);
        if (u.isEmpty()) throw new IllegalArgumentException("Username is required");

        return userRepository.findByUsername(u)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with username: " + u));
    }

    private String safeTrim(String s) {
        return Objects.toString(s, "").trim();
    }

    // ✅ 409
    public static class ConflictException extends RuntimeException {
        public ConflictException(String message) { super(message); }
    }
}
