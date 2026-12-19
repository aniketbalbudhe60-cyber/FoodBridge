package com.foodbridge.controller;

import com.foodbridge.dto.PlatformDtos.AssignVolunteerPayload;
import com.foodbridge.model.User;
import com.foodbridge.model.VolunteerAssignment;
import com.foodbridge.service.AuthService;
import com.foodbridge.service.VolunteerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/volunteers")
public class VolunteerController {

    private final VolunteerService volunteerService;
    private final AuthService authService;

    public VolunteerController(VolunteerService volunteerService, AuthService authService) {
        this.volunteerService = volunteerService;
        this.authService = authService;
    }

    @GetMapping("/tasks")
    @PreAuthorize("hasAnyRole('VOLUNTEER', 'ADMIN')")
    public List<VolunteerAssignment> tasks(Authentication authentication) {
        User user = authService.getByEmail(authentication.getName());
        return volunteerService.getTasks(user);
    }

    @PostMapping("/assign")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('NGO', 'ADMIN')")
    public VolunteerAssignment assign(@Valid @RequestBody AssignVolunteerPayload payload, Authentication authentication) {
        return volunteerService.assignVolunteer(payload, authService.getByEmail(authentication.getName()));
    }

    @PutMapping("/tasks/{id}/accept")
    @PreAuthorize("hasAnyRole('VOLUNTEER', 'ADMIN')")
    public VolunteerAssignment accept(@PathVariable String id, Authentication authentication) {
        return volunteerService.acceptTask(id, authService.getByEmail(authentication.getName()));
    }

    @PutMapping("/tasks/{id}/reject")
    @PreAuthorize("hasAnyRole('VOLUNTEER', 'ADMIN')")
    public VolunteerAssignment reject(@PathVariable String id, Authentication authentication) {
        return volunteerService.rejectTask(id, authService.getByEmail(authentication.getName()));
    }

    @PutMapping("/tasks/{id}/pickup")
    @PreAuthorize("hasAnyRole('VOLUNTEER', 'ADMIN')")
    public VolunteerAssignment pickup(@PathVariable String id, Authentication authentication) {
        return volunteerService.confirmPickup(id, authService.getByEmail(authentication.getName()));
    }

    @PutMapping("/tasks/{id}/complete")
    @PreAuthorize("hasAnyRole('VOLUNTEER', 'ADMIN')")
    public VolunteerAssignment complete(@PathVariable String id, Authentication authentication) {
        return volunteerService.confirmDelivery(id, authService.getByEmail(authentication.getName()));
    }
}
