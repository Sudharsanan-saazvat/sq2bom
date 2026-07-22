package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.MisysPartNumberDto;
import saazvat.com.web_api.exception.DuplicateRecordException;
import saazvat.com.web_api.model.MisysPartNumber;
import saazvat.com.web_api.repository.MisysPartNumberRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class MisysPartNumberService {

    private final MisysPartNumberRepository repository;

    public MisysPartNumberService(MisysPartNumberRepository repository) {
        this.repository = repository;
    }

    // ✅ Create with Duplicate Check
    public MisysPartNumberDto.Response create(MisysPartNumberDto.Request request) {

        String trimmedName = request.getName() != null ? request.getName().trim() : null;

        if (trimmedName != null && repository.existsByNameIgnoreCaseAndIsDeletedFalse(trimmedName)) {
            throw new DuplicateRecordException("Misys Part Number '" + trimmedName + "' already exists.");
        }

        MisysPartNumber entity = MisysPartNumber.builder()
                .name(trimmedName)
                .description(request.getDescription() != null ? request.getDescription().trim() : null)
                .createdBy(request.getRequestedBy())
                .build();

        return mapToDTO(repository.save(entity));
    }

    public List<MisysPartNumberDto.Response> getAll() {
        return repository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    public MisysPartNumberDto.Response getById(UUID id) {
        MisysPartNumber entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Misys Part Number not found with id: " + id));

        return mapToDTO(entity);
    }

    public MisysPartNumberDto.Response update(UUID id, MisysPartNumberDto.Request request) {

        MisysPartNumber entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Misys Part Number not found with id: " + id));

        String trimmedName = request.getName() != null ? request.getName().trim() : null;

        if (trimmedName != null && repository.existsByNameIgnoreCaseAndIsDeletedFalseAndIdNot(trimmedName, id)) {
            throw new IllegalArgumentException("Another Misys Part Number '" + trimmedName + "' already exists.");
        }

        entity.setName(trimmedName);
        entity.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        entity.setModifiedBy(request.getRequestedBy());

        return mapToDTO(repository.save(entity));
    }

    public void delete(UUID id, String deletedBy) {

        MisysPartNumber entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Misys Part Number not found with id: " + id));

        entity.setDeleted(true);
        entity.setDeletedBy(deletedBy);
        entity.setDeletedOn(LocalDateTime.now());

        repository.save(entity);
    }

    private MisysPartNumberDto.Response mapToDTO(MisysPartNumber entity) {
        return MisysPartNumberDto.Response.builder()
                .id(entity.getId())
                .name(entity.getName())
                .description(entity.getDescription())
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