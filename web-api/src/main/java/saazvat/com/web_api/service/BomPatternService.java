package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.BomPatternDto;
import saazvat.com.web_api.model.BomPattern;
import saazvat.com.web_api.repository.BomPatternRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class BomPatternService {

    private final BomPatternRepository repository;

    public BomPatternService(BomPatternRepository repository) {
        this.repository = repository;
    }

    // ✅ Create
    public BomPatternDto.Response create(BomPatternDto.Request request) {

        BomPattern entity = BomPattern.builder()
                .unitFamilyId(request.getUnitFamilyId())
                .misysPartSetId(request.getMisysPartSetId())
                .createdBy(request.getRequestedBy())
                .build();

        return mapToDTO(repository.save(entity));
    }

    // ✅ Get All
    public List<BomPatternDto.Response> getAll() {
        return repository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    // ✅ Get By Id
    public BomPatternDto.Response getById(UUID id) {

        BomPattern entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("BOM Pattern not found with id: " + id));

        return mapToDTO(entity);
    }

    // ✅ Update
    public BomPatternDto.Response update(UUID id, BomPatternDto.Request request) {

        BomPattern entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("BOM Pattern not found with id: " + id));

        entity.setUnitFamilyId(request.getUnitFamilyId());
        entity.setMisysPartSetId(request.getMisysPartSetId());
        entity.setModifiedBy(request.getRequestedBy());

        return mapToDTO(repository.save(entity));
    }

    // ✅ Soft Delete
    public void delete(UUID id, String deletedBy) {

        BomPattern entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("BOM Pattern not found with id: " + id));

        entity.setDeleted(true);
        entity.setDeletedBy(deletedBy);
        entity.setDeletedOn(LocalDateTime.now());

        repository.save(entity);
    }

    private BomPatternDto.Response mapToDTO(BomPattern entity) {
        return BomPatternDto.Response.builder()
                .id(entity.getId())
                .unitFamilyId(entity.getUnitFamilyId())
                .misysPartSetId(entity.getMisysPartSetId())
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