package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.SeriesDto;
import saazvat.com.web_api.exception.DuplicateRecordException;
import saazvat.com.web_api.model.Series;
import saazvat.com.web_api.repository.SeriesRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class SeriesService {

    private final SeriesRepository repository;

    public SeriesService(SeriesRepository repository) {
        this.repository = repository;
    }

    // ✅ Create
    public SeriesDto.Response create(SeriesDto.Request request) {

        // Validate uniqueness on Create
        if (repository.existsByNameIgnoreCaseAndIsDeletedFalse(request.getName().trim())) {
            throw new DuplicateRecordException("Series with name '" + request.getName().trim() + "' already exists.");
        }

        if (request.getAbbreviation() != null &&
                repository.existsByAbbreviationIgnoreCaseAndIsDeletedFalse(request.getAbbreviation().trim())) {
            throw new DuplicateRecordException(
                    "Series with abbreviation '" + request.getAbbreviation().trim() + "' already exists.");
        }

        Series entity = Series.builder()
                .name(request.getName().trim())
                .abbreviation(request.getAbbreviation() != null ? request.getAbbreviation().trim() : null)
                .createdBy(request.getRequestedBy())
                .build();

        return mapToDTO(repository.save(entity));
    }

    // ✅ Get All
    public List<SeriesDto.Response> getAll() {
        return repository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    // ✅ Get By Id
    public SeriesDto.Response getById(UUID id) {

        Series entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Series not found with id: " + id));

        return mapToDTO(entity);
    }

    // ✅ Update
    public SeriesDto.Response update(UUID id, SeriesDto.Request request) {

        Series entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Series not found with id: " + id));

        entity.setName(request.getName());
        entity.setAbbreviation(request.getAbbreviation());
        entity.setModifiedBy(request.getRequestedBy());

        return mapToDTO(repository.save(entity));
    }

    // ✅ Soft Delete
    public void delete(UUID id, String deletedBy) {

        Series entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Series not found with id: " + id));

        entity.setDeleted(true);
        entity.setDeletedBy(deletedBy);
        entity.setDeletedOn(LocalDateTime.now());

        repository.save(entity);
    }

    private SeriesDto.Response mapToDTO(Series entity) {
        return SeriesDto.Response.builder()
                .id(entity.getId())
                .name(entity.getName())
                .abbreviation(entity.getAbbreviation())
                .isActive(entity.isActive())
                .isDeleted(entity.isDeleted())
                .createdBy(entity.getCreatedBy())
                .modifiedBy(entity.getModifiedBy())
                .deletedBy(entity.getDeletedBy())
                .createdOn(entity.getCreatedOn() != null ? entity.getCreatedOn().toString() : null)
                .modifiedOn(entity.getModifiedOn() != null ? entity.getModifiedOn().toString() : null)
                .deletedOn(entity.getDeletedOn() != null ? entity.getDeletedOn().toString() : null)
                .build();
    }
}