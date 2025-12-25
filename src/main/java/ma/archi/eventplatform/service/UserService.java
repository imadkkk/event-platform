package ma.archi.eventplatform.service;

import ma.archi.eventplatform.dto.RegisterRequest;
import ma.archi.eventplatform.entity.User;

public interface UserService {

    /**
     * Inscription d’un nouvel utilisateur avec rôle.
     */
    User registerUser(RegisterRequest request);

    /**
     * Récupérer un utilisateur par son username (ex : pour /api/auth/me).
     */
    User findByUsername(String username);
}
