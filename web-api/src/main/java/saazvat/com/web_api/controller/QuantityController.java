package saazvat.com.web_api.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import saazvat.com.web_api.dto.QuantityDto;
import saazvat.com.web_api.service.QuantityService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/quantities")
public class QuantityController {

    private final QuantityService service;

    public QuantityController(QuantityService service) {
        this.service = service;
    }

    // ✅ Create
    @PostMapping
    public ResponseEntity<QuantityDto.Response> create(
            @RequestBody QuantityDto.Request request) {

        return new ResponseEntity<>(service.create(request), HttpStatus.CREATED);
    }

    // ✅ Get All
    @GetMapping
    public ResponseEntity<List<QuantityDto.Response>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    // ✅ Get By Id
    @GetMapping("/{id}")
    public ResponseEntity<QuantityDto.Response> getById(
            @PathVariable UUID id) {

        return ResponseEntity.ok(service.getById(id));
    }

    // ✅ Update
    @PutMapping("/{id}")
    public ResponseEntity<QuantityDto.Response> update(
            @PathVariable UUID id,
            @RequestBody QuantityDto.Request request) {

        return ResponseEntity.ok(service.update(id, request));
    }

    // ✅ Soft Delete
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable UUID id,
            @RequestParam String deletedBy) {

        service.delete(id, deletedBy);
        return ResponseEntity.noContent().build();
    }
}