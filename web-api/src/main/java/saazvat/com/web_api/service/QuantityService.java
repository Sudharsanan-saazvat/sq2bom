package saazvat.com.web_api.service;

import org.springframework.stereotype.Service;

import saazvat.com.web_api.dto.QuantityDto;
import saazvat.com.web_api.model.Quantity;
import saazvat.com.web_api.repository.QuantityRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class QuantityService {

    private final QuantityRepository repository;

    public QuantityService(QuantityRepository repository) {
        this.repository = repository;
    }

    // ✅ Create
    public QuantityDto.Response create(QuantityDto.Request request) {

        Quantity entity = Quantity.builder()
                .name(request.getName())
                .createdBy(request.getRequestedBy())
                .build();

        return mapToDTO(repository.save(entity));
    }

    // ✅ Get All (Only Non-Deleted)
    public List<QuantityDto.Response> getAll() {
        return repository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    // ✅ Get By Id
    public QuantityDto.Response getById(UUID id) {

        Quantity entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Quantity not found with id: " + id));

        return mapToDTO(entity);
    }

    // ✅ Update
    public QuantityDto.Response update(UUID id, QuantityDto.Request request) {

        Quantity entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Quantity not found with id: " + id));

        entity.setName(request.getName());
        entity.setModifiedBy(request.getRequestedBy());

        return mapToDTO(repository.save(entity));
    }

    // ✅ Soft Delete
    public void delete(UUID id, String deletedBy) {

        Quantity entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Quantity not found with id: " + id));

        entity.setDeleted(true);
        entity.setDeletedBy(deletedBy);
        entity.setDeletedOn(LocalDateTime.now());

        repository.save(entity);
    }

    // ✅ Mapping Method
    private QuantityDto.Response mapToDTO(Quantity entity) {
        return QuantityDto.Response.builder()
                .id(entity.getId())
                .name(entity.getName())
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