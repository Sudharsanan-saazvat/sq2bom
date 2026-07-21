package saazvat.com.web_api.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import saazvat.com.web_api.dto.UserRegisterRequest;
import saazvat.com.web_api.model.User;
import saazvat.com.web_api.service.UserService;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    // Only ADMIN can create users
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createUser(@Valid @RequestBody UserRegisterRequest request) {
        try {
            User user = userService.createUser(request);
            return ResponseEntity.ok(Map.of(
                    "message", "User created successfully",
                    "username", user.getUsername(),
                    "role", user.getRole().name()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}
