package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.UnitFamilyDto;
import saazvat.com.web_api.model.UnitFamily;
import saazvat.com.web_api.repository.UnitFamilyRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class UnitFamilyService {

    private final UnitFamilyRepository repository;

    public UnitFamilyService(UnitFamilyRepository repository) {
        this.repository = repository;
    }

    // ✅ Create
    public UnitFamilyDto.Response create(UnitFamilyDto.Request request) {

        UnitFamily entity = UnitFamily.builder()
                .modelId(request.getModelId())
                .sizeId(request.getSizeId())
                .refrigerant(request.getRefrigerant())
                .powerSupplyId(request.getPowerSupplyId())
                .createdBy(request.getRequestedBy())
                .build();

        return mapToDTO(repository.save(entity));
    }

    // ✅ Get All
    public List<UnitFamilyDto.Response> getAll() {
        return repository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    // ✅ Get By Id
    public UnitFamilyDto.Response getById(UUID id) {

        UnitFamily entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Unit Family not found with id: " + id));

        return mapToDTO(entity);
    }

    // ✅ Update
    public UnitFamilyDto.Response update(UUID id, UnitFamilyDto.Request request) {

        UnitFamily entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Unit Family not found with id: " + id));

        entity.setModelId(request.getModelId());
        entity.setSizeId(request.getSizeId());
        entity.setRefrigerant(request.getRefrigerant());
        entity.setPowerSupplyId(request.getPowerSupplyId());
        entity.setModifiedBy(request.getRequestedBy());

        return mapToDTO(repository.save(entity));
    }

    // ✅ Soft Delete
    public void delete(UUID id, String deletedBy) {

        UnitFamily entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Unit Family not found with id: " + id));

        entity.setDeleted(true);
        entity.setDeletedBy(deletedBy);
        entity.setDeletedOn(LocalDateTime.now());

        repository.save(entity);
    }

    private UnitFamilyDto.Response mapToDTO(UnitFamily entity) {
        return UnitFamilyDto.Response.builder()
                .id(entity.getId())
                .modelId(entity.getModelId())
                .sizeId(entity.getSizeId())
                .refrigerant(entity.getRefrigerant())
                .powerSupplyId(entity.getPowerSupplyId())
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