package saazvat.com.web_api.controller;

import saazvat.com.web_api.dto.UnitFamilyDto;
import saazvat.com.web_api.service.UnitFamilyService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/unit-families")
public class UnitFamilyController {

    private final UnitFamilyService service;

    public UnitFamilyController(UnitFamilyService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<UnitFamilyDto.Response> create(
            @RequestBody UnitFamilyDto.Request request) {
        return new ResponseEntity<>(service.create(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<UnitFamilyDto.Response>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<UnitFamilyDto.Response> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UnitFamilyDto.Response> update(
            @PathVariable UUID id,
            @RequestBody UnitFamilyDto.Request request) {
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