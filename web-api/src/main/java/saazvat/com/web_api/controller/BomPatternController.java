package saazvat.com.web_api.controller;

import saazvat.com.web_api.dto.BomPatternDto;
import saazvat.com.web_api.service.BomPatternService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/bom-patterns")
public class BomPatternController {

    private final BomPatternService service;

    public BomPatternController(BomPatternService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<BomPatternDto.Response> create(
            @RequestBody BomPatternDto.Request request) {
        return new ResponseEntity<>(service.create(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<BomPatternDto.Response>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<BomPatternDto.Response> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BomPatternDto.Response> update(
            @PathVariable UUID id,
            @RequestBody BomPatternDto.Request request) {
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