package saazvat.com.web_api.controller;

import saazvat.com.web_api.dto.PowerSupplyDto;
import saazvat.com.web_api.service.PowerSupplyService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/power-supplies")
public class PowerSupplyController {

    private final PowerSupplyService service;

    public PowerSupplyController(PowerSupplyService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<PowerSupplyDto.Response> create(
            @RequestBody PowerSupplyDto.Request request) {
        return new ResponseEntity<>(service.create(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<PowerSupplyDto.Response>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<PowerSupplyDto.Response> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PowerSupplyDto.Response> update(
            @PathVariable UUID id,
            @RequestBody PowerSupplyDto.Request request) {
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