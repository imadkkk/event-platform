package ma.archi.eventplatform.controller;

import jakarta.validation.Valid;
import ma.archi.eventplatform.dto.AuthResponse;
import ma.archi.eventplatform.dto.LoginRequest;
import ma.archi.eventplatform.dto.RegisterRequest;
import ma.archi.eventplatform.entity.User;
import ma.archi.eventplatform.security.jwt.JwtUtil;
import ma.archi.eventplatform.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;

    public AuthController(UserService userService,
                          JwtUtil jwtUtil,
                          AuthenticationManager authenticationManager) {
        this.userService = userService;
        this.jwtUtil = jwtUtil;
        this.authenticationManager = authenticationManager;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {

        // ✅ role optionnel -> USER par défaut
        String requestedRole = request.getRole() == null ? "" : request.getRole().trim().toUpperCase();
        if (requestedRole.isBlank()) {
            requestedRole = "USER";
            request.setRole("USER");
        }

        // ✅ sécurité: interdire ADMIN via register
        if ("ADMIN".equals(requestedRole) || "ROLE_ADMIN".equals(requestedRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You cannot register as ADMIN."));
        }

        // ✅ normaliser: "ROLE_USER" => "USER", "ROLE_ORGANIZER" => "ORGANIZER"
        if (requestedRole.startsWith("ROLE_")) {
            requestedRole = requestedRole.substring("ROLE_".length());
            request.setRole(requestedRole);
        }

        // ✅ autoriser uniquement USER / ORGANIZER
        if (!List.of("USER", "ORGANIZER").contains(requestedRole)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "role must be USER or ORGANIZER"));
        }

        User user = userService.registerUser(request);

        Map<String, Object> body = Map.of(
                "id", user.getId(),
                "username", user.getUsername(),
                "email", user.getEmail(),
                "roles", user.getRoles().stream().map(r -> r.getName()).collect(Collectors.toList())
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
            );

            SecurityContextHolder.getContext().setAuthentication(authentication);

            String username = authentication.getName();
            String token = jwtUtil.generateToken(username, request.isRememberMe());

            User user = userService.findByUsername(username);
            List<String> roles = user.getRoles().stream().map(r -> r.getName()).collect(Collectors.toList());

            return ResponseEntity.ok(new AuthResponse(token, username, roles));
        } catch (BadCredentialsException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid username or password"));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication authentication) {
        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getName())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Unauthorized"));
        }

        String username = authentication.getName();
        User user = userService.findByUsername(username);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Unauthorized"));
        }

        Map<String, Object> body = Map.of(
                "id", user.getId(),
                "username", user.getUsername(),
                "email", user.getEmail(),
                "roles", user.getRoles().stream().map(r -> r.getName()).collect(Collectors.toList())
        );

        return ResponseEntity.ok(body);
    }
}
