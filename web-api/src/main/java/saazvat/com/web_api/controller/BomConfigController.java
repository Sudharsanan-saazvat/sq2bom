package saazvat.com.web_api.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import saazvat.com.web_api.dto.BomConfigDto;
import saazvat.com.web_api.service.BomConfigService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/bom-configs")
public class BomConfigController {

    private final BomConfigService service;

    public BomConfigController(BomConfigService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<BomConfigDto.Response> create(
            @RequestBody BomConfigDto.Request request) {
        return new ResponseEntity<>(service.create(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<BomConfigDto.Response>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<BomConfigDto.Response> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BomConfigDto.Response> update(
            @PathVariable UUID id,
            @RequestBody BomConfigDto.Request request) {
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