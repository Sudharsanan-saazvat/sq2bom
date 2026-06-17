package saazvat.com.web_api.controller;

import saazvat.com.web_api.dto.ComponentDto;
import saazvat.com.web_api.service.ComponentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/components")
public class ComponentController {

    private final ComponentService service;

    public ComponentController(ComponentService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<ComponentDto.Response> create(
            @RequestBody ComponentDto.Request request) {
        return new ResponseEntity<>(service.create(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<ComponentDto.Response>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ComponentDto.Response> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @GetMapping("/category/{categoryId}")
    public ResponseEntity<List<ComponentDto.Response>> getByCategory(
            @PathVariable UUID categoryId) {
        return ResponseEntity.ok(service.getByCategory(categoryId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ComponentDto.Response> update(
            @PathVariable UUID id,
            @RequestBody ComponentDto.Request request) {
        return ResponseEntity.ok(service.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable UUID id,
            @RequestParam String deletedBy) {
        service.delete(id, deletedBy);
        return ResponseEntity.noContent().build();
    }
}