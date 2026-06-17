package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.ComponentDto;
import saazvat.com.web_api.model.Component;
import saazvat.com.web_api.repository.ComponentRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class ComponentService {

    private final ComponentRepository repository;

    public ComponentService(ComponentRepository repository) {
        this.repository = repository;
    }

    // ✅ Create
    public ComponentDto.Response create(ComponentDto.Request request) {

        Component entity = Component.builder()
                .categoryId(request.getCategoryId())
                .name(request.getName())
                .createdBy(request.getRequestedBy())
                .build();

        return mapToDTO(repository.save(entity));
    }

    // ✅ Get All
    public List<ComponentDto.Response> getAll() {
        return repository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    // ✅ Get By Id
    public ComponentDto.Response getById(UUID id) {

        Component entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Component not found with id: " + id));

        return mapToDTO(entity);
    }

    // ✅ Get By Category
    public List<ComponentDto.Response> getByCategory(UUID categoryId) {
        return repository.findByCategoryIdAndIsDeletedFalse(categoryId)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    // ✅ Update
    public ComponentDto.Response update(UUID id, ComponentDto.Request request) {

        Component entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Component not found with id: " + id));

        entity.setCategoryId(request.getCategoryId());
        entity.setName(request.getName());
        entity.setModifiedBy(request.getRequestedBy());

        return mapToDTO(repository.save(entity));
    }

    // ✅ Soft Delete
    public void delete(UUID id, String deletedBy) {

        Component entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Component not found with id: " + id));

        entity.setDeleted(true);
        entity.setDeletedBy(deletedBy);
        entity.setDeletedOn(LocalDateTime.now());

        repository.save(entity);
    }

    private ComponentDto.Response mapToDTO(Component entity) {
        return ComponentDto.Response.builder()
                .id(entity.getId())
                .categoryId(entity.getCategoryId())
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