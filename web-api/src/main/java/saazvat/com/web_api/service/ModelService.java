package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.ModelDto;
import saazvat.com.web_api.exception.DuplicateRecordException;
import saazvat.com.web_api.model.Model;
import saazvat.com.web_api.model.Series;
import saazvat.com.web_api.repository.ModelRepository;
import saazvat.com.web_api.repository.SeriesRepository;

import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class ModelService {

    private final ModelRepository modelRepository;

    private final SeriesRepository seriesRepository;

    public ModelService(ModelRepository modelRepository, SeriesRepository seriesRepository) {
        this.modelRepository = modelRepository;
        this.seriesRepository = seriesRepository;
    }

   // ✅ Create Model
public ModelDto.Response createModel(ModelDto.Request request) {

    // Throws ResourceNotFoundException -> Triggers HTTP 404 Not Found
    Series series = seriesRepository.findByIdAndIsDeletedFalse(request.getSeriesId()).orElse(null);
    if (series == null) {
        throw new RuntimeException("Series not found with id: " + request.getSeriesId());
    }
    

    String trimmedName = request.getName() != null ? request.getName().trim() : null;

    if (trimmedName != null
            && modelRepository.existsByNameIgnoreCaseAndSeriesIdAndIsDeletedFalse(trimmedName, series)) {
        // Throws DuplicateRecordException -> Triggers HTTP 409 Conflict
        throw new DuplicateRecordException("Model with name '" + trimmedName + "' already exists under this Series.");
    }

    Model entity = Model.builder()
            .name(trimmedName)
            .seriesId(series)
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

        Series series = seriesRepository.findByIdAndIsDeletedFalse(request.getSeriesId())
                .orElseThrow(() -> new RuntimeException("Series not found with id: " + request.getSeriesId()));

        String trimmedName = request.getName() != null ? request.getName().trim() : null;

        if (trimmedName != null && modelRepository
                .existsByNameIgnoreCaseAndSeriesIdAndIsDeletedFalseAndIdNot(trimmedName, series, id)) {
            throw new IllegalArgumentException(
                    "Another model with name '" + trimmedName + "' already exists under this Series.");
        }

        entity.setName(trimmedName);
        entity.setSeriesId(series);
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
                .seriesId(entity.getSeriesId().getId())
                .isActive(entity.isActive())
                .createdOn(entity.getCreatedOn().toString())
                .build();
    }
}