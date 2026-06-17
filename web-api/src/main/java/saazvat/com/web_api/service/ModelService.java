package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.ModelDto;
import saazvat.com.web_api.model.Model;
import saazvat.com.web_api.repository.ModelRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class ModelService {

    private final ModelRepository modelRepository;

    public ModelService(ModelRepository modelRepository) {
        this.modelRepository = modelRepository;
    }

    public ModelDto.Response createModel(ModelDto.Request request) {
        Model entity = Model.builder()
                .name(request.getName())
                .seriesId(request.getSeriesId())
                .createdBy(request.getRequestedBy())
                .build();

        Model saved = modelRepository.save(entity);
        return mapToResponseDTO(saved);
    }

    public List<ModelDto.Response> getAllModels() {
        return modelRepository.findByIsDeletedFalse().stream()
                .map(this::mapToResponseDTO)
                .toList(); // Clean Java 21 stream collector
    }

    public ModelDto.Response getModelById(UUID id) {
        Model entity = modelRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Model not found with id: " + id));
        return mapToResponseDTO(entity);
    }

    public ModelDto.Response updateModel(UUID id, ModelDto.Request request) {
        Model entity = modelRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Model not found with id: " + id));

        entity.setName(request.getName());
        entity.setSeriesId(request.getSeriesId());
        entity.setModifiedBy(request.getRequestedBy());

        return mapToResponseDTO(modelRepository.save(entity));
    }

    public void deleteModel(UUID id, String deletedBy) {
        Model entity = modelRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Model not found with id: " + id));

        // Soft delete implementation based on your database columns
        entity.setDeleted(true);
        entity.setDeletedOn(LocalDateTime.now());
        entity.setDeletedBy(deletedBy);
        modelRepository.save(entity);
    }

    private ModelDto.Response mapToResponseDTO(Model entity) {
        return ModelDto.Response.builder()
                .id(entity.getId())
                .name(entity.getName())
                .seriesId(entity.getSeriesId())
                .isActive(entity.isActive())
                .createdOn(entity.getCreatedOn().toString())
                .build();
    }
}