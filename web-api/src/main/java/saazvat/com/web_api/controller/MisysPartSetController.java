package saazvat.com.web_api.controller;

import saazvat.com.web_api.dto.MisysPartSetDto;
import saazvat.com.web_api.service.MisysPartSetService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/misys-part-sets")
public class MisysPartSetController {

    private final MisysPartSetService service;

    public MisysPartSetController(MisysPartSetService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<MisysPartSetDto.Response> create(
            @RequestBody MisysPartSetDto.Request request) {
        return new ResponseEntity<>(service.create(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<MisysPartSetDto.Response>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MisysPartSetDto.Response> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MisysPartSetDto.Response> update(
            @PathVariable UUID id,
            @RequestBody MisysPartSetDto.Request request) {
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