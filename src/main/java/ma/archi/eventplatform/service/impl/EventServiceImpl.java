package ma.archi.eventplatform.service.impl;

import ma.archi.eventplatform.dto.EventDto;
import ma.archi.eventplatform.entity.Event;
import ma.archi.eventplatform.entity.Reservation;
import ma.archi.eventplatform.entity.User;
import ma.archi.eventplatform.entity.enums.ReservationStatus;
import ma.archi.eventplatform.exception.ResourceNotFoundException;
import ma.archi.eventplatform.repository.EventRepository;
import ma.archi.eventplatform.repository.UserRepository;
import ma.archi.eventplatform.service.EventService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class EventServiceImpl implements EventService {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public EventServiceImpl(EventRepository eventRepository,
            UserRepository userRepository) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    @Override
    public EventDto createEvent(EventDto eventDto) {
        validateEventDto(eventDto);

        User currentUser = getCurrentUser();
        boolean isAdmin = hasRole("ROLE_ADMIN");

        Event event = mapToEntity(eventDto);

        // ✅ owner = current user par défaut (organizer/admin)
        event.setOrganizer(currentUser);

        // ✅ ADMIN peut choisir owner via organizerId (optionnel)
        if (isAdmin && eventDto.getOrganizerId() != null) {
            User organizer = userRepository.findById(eventDto.getOrganizerId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Organizer not found with id " + eventDto.getOrganizerId()));
            event.setOrganizer(organizer);
        }

        Event saved = eventRepository.save(event);
        return mapToDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public EventDto getEventById(Long id) {
        if (id == null)
            throw new IllegalArgumentException("id is required");

        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id " + id));

        return mapToDto(event);
    }

    @Override
    @Transactional(readOnly = true)
    public List<EventDto> getAllEvents() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            throw new SecurityException("Unauthorized");
        }

        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> Objects.equals(a.getAuthority(), "ROLE_ADMIN"));

        boolean isOrganizer = auth.getAuthorities().stream()
                .anyMatch(a -> Objects.equals(a.getAuthority(), "ROLE_ORGANIZER"));

        // ✅ Organizer voit فقط ديالو
        if (isOrganizer && !isAdmin) {
            User me = getCurrentUser();
            return eventRepository.findByOrganizer(me)
                    .stream()
                    .map(this::mapToDto)
                    .collect(Collectors.toList());
        }

        // ✅ USER + ADMIN => voir tout
        return eventRepository.findAll()
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    public EventDto updateEvent(Long id, EventDto eventDto) {
        if (id == null)
            throw new IllegalArgumentException("id is required");
        validateEventDto(eventDto);

        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id " + id));

        ensureCurrentUserCanModify(event);

        // ✅ champs classiques
        event.setTitle(eventDto.getTitle().trim());
        event.setDescription(eventDto.getDescription() != null ? eventDto.getDescription().trim() : null);
        event.setType(eventDto.getType().trim());
        event.setEventDateTime(eventDto.getEventDateTime());
        event.setLocation(eventDto.getLocation().trim());
        event.setPricePerTicket(eventDto.getPricePerTicket());

        // ✅ champs "match de foot" (text)
        event.setOrganizerName(eventDto.getOrganizerName().trim());
        event.setLeague(eventDto.getLeague().trim());

        // ✅ participants
        event.setParticipants(normalizeParticipants(eventDto.getParticipants()));

        // ✅ ADMIN peut changer owner (optionnel)
        if (hasRole("ROLE_ADMIN") && eventDto.getOrganizerId() != null) {
            User organizer = userRepository.findById(eventDto.getOrganizerId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Organizer not found with id " + eventDto.getOrganizerId()));
            event.setOrganizer(organizer);
        }

        // ✅ tickets : on ne peut pas descendre sous les tickets déjà réservés
        // (PENDING/CONFIRMED)
        Integer newTicketsAvailable = eventDto.getTotalTickets();
        if (newTicketsAvailable == null || newTicketsAvailable <= 0) {
            throw new IllegalArgumentException("totalTickets must be > 0");
        }

        int reservedConfirmedOrPending = countReservedTickets(event);
        if (newTicketsAvailable < reservedConfirmedOrPending) {
            throw new IllegalArgumentException(
                    "totalTickets cannot be less than already reserved tickets (" + reservedConfirmedOrPending + ")");
        }

        event.setTotalTickets(newTicketsAvailable);

        Event updated = eventRepository.save(event);
        return mapToDto(updated);
    }

    @Override
    public void deleteEvent(Long id) {
        if (id == null)
            throw new IllegalArgumentException("id is required");

        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id " + id));

        ensureCurrentUserCanModify(event);

        eventRepository.delete(event);
    }

    // ---------- Mapping ----------

    private EventDto mapToDto(Event event) {
        Long organizerId = event.getOrganizer() != null ? event.getOrganizer().getId() : null;
        String organizerUsername = event.getOrganizer() != null ? event.getOrganizer().getUsername() : null;

        Set<String> organizerRoles = new LinkedHashSet<>();
        if (event.getOrganizer() != null && event.getOrganizer().getRoles() != null) {
            event.getOrganizer().getRoles().forEach(r -> {
                if (r != null && r.getName() != null)
                    organizerRoles.add(r.getName());
            });
        }

        return EventDto.builder()
                .id(event.getId())
                .title(event.getTitle())
                .description(event.getDescription())
                .type(event.getType())
                .eventDateTime(event.getEventDateTime())
                .location(event.getLocation())
                .totalTickets(event.getTotalTickets())
                .pricePerTicket(event.getPricePerTicket())
                .organizerId(organizerId)
                .organizerUsername(organizerUsername)
                .organizerRoles(organizerRoles)
                .organizerName(event.getOrganizerName())
                .league(event.getLeague())
                .participants(event.getParticipants() != null
                        ? new LinkedHashSet<>(event.getParticipants())
                        : new LinkedHashSet<>())
                .build();
    }

    private Event mapToEntity(EventDto dto) {
        Event event = new Event();
        event.setTitle(dto.getTitle().trim());
        event.setDescription(dto.getDescription() != null ? dto.getDescription().trim() : null);
        event.setType(dto.getType().trim());
        event.setEventDateTime(dto.getEventDateTime());
        event.setLocation(dto.getLocation().trim());
        event.setTotalTickets(dto.getTotalTickets());
        event.setPricePerTicket(dto.getPricePerTicket());

        event.setOrganizerName(dto.getOrganizerName().trim());
        event.setLeague(dto.getLeague().trim());

        event.setParticipants(normalizeParticipants(dto.getParticipants()));
        return event;
    }

    private Set<String> normalizeParticipants(Set<String> participants) {
        if (participants == null)
            return new LinkedHashSet<>();
        return participants.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    // ---------- Helpers Auth ----------

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getName())) {
            throw new SecurityException("Unauthorized");
        }
        return userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    private void ensureCurrentUserCanModify(Event event) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getName())) {
            throw new SecurityException("Unauthorized");
        }

        boolean isAdmin = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(auth -> Objects.equals(auth, "ROLE_ADMIN"));

        boolean isOrganizer = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(auth -> Objects.equals(auth, "ROLE_ORGANIZER"));

        User currentUser = getCurrentUser();

        // ✅ Allow ADMIN and ORGANIZER to delete/edit ANY event
        if (!isAdmin && !isOrganizer) {
            if (event.getOrganizer() == null || event.getOrganizer().getId() == null
                    || !Objects.equals(event.getOrganizer().getId(), currentUser.getId())) {
                throw new SecurityException("You are not allowed to modify this event");
            }
        }
    }

    private boolean hasRole(String role) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated())
            return false;
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(a -> Objects.equals(a, role));
    }

    // ---------- Business helpers ----------

    private int countReservedTickets(Event event) {
        if (event.getReservations() == null)
            return 0;

        return event.getReservations().stream()
                .filter(Objects::nonNull)
                .filter(r -> r.getStatus() == ReservationStatus.PENDING || r.getStatus() == ReservationStatus.CONFIRMED)
                .map(Reservation::getNumberOfTickets)
                .filter(Objects::nonNull)
                .reduce(0, Integer::sum);
    }

    // ---------- Validation ----------

    private void validateEventDto(EventDto dto) {
        if (dto == null)
            throw new IllegalArgumentException("Event data is required");

        if (dto.getTitle() == null || dto.getTitle().trim().isEmpty())
            throw new IllegalArgumentException("title is required");

        if (dto.getType() == null || dto.getType().trim().isEmpty())
            throw new IllegalArgumentException("type is required");

        if (dto.getEventDateTime() == null)
            throw new IllegalArgumentException("eventDateTime is required");

        if (dto.getLocation() == null || dto.getLocation().trim().isEmpty())
            throw new IllegalArgumentException("location is required");

        if (dto.getTotalTickets() == null || dto.getTotalTickets() <= 0)
            throw new IllegalArgumentException("totalTickets must be > 0");

        if (dto.getPricePerTicket() == null || dto.getPricePerTicket() < 0)
            throw new IllegalArgumentException("pricePerTicket must be >= 0");

        // ✅ NEW: organizerName + league obligatoires
        if (dto.getOrganizerName() == null || dto.getOrganizerName().trim().isEmpty()) {
            throw new IllegalArgumentException("organizerName est obligatoire (ex: FIFA, FRMF, UEFA...)");
        }
        if (dto.getLeague() == null || dto.getLeague().trim().isEmpty()) {
            throw new IllegalArgumentException("league est obligatoire (ex: Botola Pro, Champions League...)");
        }

        // ✅ FOOTBALL: participants (2 équipes) obligatoire
        if (dto.getType() != null && dto.getType().trim().equalsIgnoreCase("FOOTBALL")) {
            Set<String> p = dto.getParticipants();
            int size = (p == null) ? 0
                    : (int) p.stream().filter(Objects::nonNull).map(String::trim).filter(s -> !s.isEmpty()).count();
            if (size != 2) {
                throw new IllegalArgumentException("FOOTBALL doit avoir exactement 2 participants (2 équipes).");
            }
        }
    }
}
