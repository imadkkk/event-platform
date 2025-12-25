package ma.archi.eventplatform.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {

    private String token;
    private String username;
    private List<String> roles;

    // ✅ compat si quelque part tu fais new AuthResponse(token)
    public AuthResponse(String token) {
        this.token = token;
    }
}
