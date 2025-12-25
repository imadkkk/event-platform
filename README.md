# 🎟️ EventVision – Event Management Platform

Plateforme de gestion d’événements (concerts, matchs, conférences)
développée avec **Spring Boot + React + JWT**.

---

## 🧱 Architecture
- Backend REST API (Spring Boot)
- Frontend SPA (React + Vite)
- Authentification JWT (stateless)
- Rôles : USER / ORGANIZER / ADMIN
- Base de données : H2 (mode fichier)
- Déploiement : Docker Compose

---

## ⚙️ Stack technique
### Backend
- Java 17
- Spring Boot 3.3.x
- Spring Security 6 + JWT
- JPA / Hibernate
- Swagger OpenAPI

### Frontend
- React + Vite
- Axios (interceptor JWT)
- UI responsive

---

## ▶️ Lancer avec Docker (recommandé)

```bash
docker compose up -d --build
