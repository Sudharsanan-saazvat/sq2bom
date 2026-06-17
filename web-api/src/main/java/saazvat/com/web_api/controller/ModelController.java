package saazvat.com.web_api.controller;

import saazvat.com.web_api.dto.ModelDto;
import saazvat.com.web_api.service.ModelService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/models")
public class ModelController {

    private final ModelService modelService;

    public ModelController(ModelService modelService) {
        this.modelService = modelService;
    }

    @PostMapping
    public ResponseEntity<ModelDto.Response> createModel(@RequestBody ModelDto.Request request) {
        return new ResponseEntity<>(modelService.createModel(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<ModelDto.Response>> getAllModels() {
        return ResponseEntity.ok(modelService.getAllModels());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ModelDto.Response> getModelById(@PathVariable UUID id) {
        return ResponseEntity.ok(modelService.getModelById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ModelDto.Response> updateModel(
            @PathVariable UUID id, 
            @RequestBody ModelDto.Request request) {
        return ResponseEntity.ok(modelService.updateModel(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteModel(
            @PathVariable UUID id, 
            @RequestParam String deletedBy) {
        modelService.deleteModel(id, deletedBy);
        return ResponseEntity.noContent().build();
    }
}