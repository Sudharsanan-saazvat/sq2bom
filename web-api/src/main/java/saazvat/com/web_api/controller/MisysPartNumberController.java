package saazvat.com.web_api.controller;

import saazvat.com.web_api.dto.MisysPartNumberDto;
import saazvat.com.web_api.service.MisysPartNumberService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/misys-part-numbers")
public class MisysPartNumberController {

    private final MisysPartNumberService service;

    public MisysPartNumberController(MisysPartNumberService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<MisysPartNumberDto.Response> create(
            @RequestBody MisysPartNumberDto.Request request) {
        return new ResponseEntity<>(service.create(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<MisysPartNumberDto.Response>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MisysPartNumberDto.Response> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MisysPartNumberDto.Response> update(
            @PathVariable UUID id,
            @RequestBody MisysPartNumberDto.Request request) {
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
