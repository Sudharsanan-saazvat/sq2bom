package saazvat.com.web_api.controller;

import saazvat.com.web_api.dto.SizeDto;
import saazvat.com.web_api.service.SizeService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/sizes")
public class SizeController {

    private final SizeService sizeService;

    public SizeController(SizeService sizeService) {
        this.sizeService = sizeService;
    }

    @PostMapping
    public ResponseEntity<SizeDto.Response> createSize(@RequestBody SizeDto.Request request) {
        return new ResponseEntity<>(sizeService.createSize(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<SizeDto.Response>> getAllSizes() {
        return ResponseEntity.ok(sizeService.getAllSizes());
    }

    @GetMapping("/{id}")
    public ResponseEntity<SizeDto.Response> getSizeById(@PathVariable UUID id) {
        return ResponseEntity.ok(sizeService.getSizeById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SizeDto.Response> updateSize(
            @PathVariable UUID id, 
            @RequestBody SizeDto.Request request) {
        return ResponseEntity.ok(sizeService.updateSize(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSize(
            @PathVariable UUID id, 
            @RequestParam String deletedBy) {
        sizeService.deleteSize(id, deletedBy);
        return ResponseEntity.noContent().build();
    }
}