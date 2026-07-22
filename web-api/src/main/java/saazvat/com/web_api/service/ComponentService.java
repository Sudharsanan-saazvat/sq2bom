package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.ComponentDto;
import saazvat.com.web_api.exception.DuplicateRecordException;
import saazvat.com.web_api.model.Category;
import saazvat.com.web_api.model.Component;
import saazvat.com.web_api.repository.CategoryRepository;
import saazvat.com.web_api.repository.ComponentRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class ComponentService {

    private final ComponentRepository repository;
    private final CategoryRepository categoryRepository;

    public ComponentService(ComponentRepository repository, CategoryRepository categoryRepository) {
        this.repository = repository;
        this.categoryRepository = categoryRepository;
    }

    // ✅ Create
    public ComponentDto.Response create(ComponentDto.Request request) {

        Category category = categoryRepository.findByIdAndIsDeletedFalse(request.getCategoryId())
                .orElseThrow(() -> new RuntimeException("Category not found with id: " + request.getCategoryId()));

        String trimmedName = request.getName() != null ? request.getName().trim() : null;

        if (trimmedName != null
                && repository.existsByNameIgnoreCaseAndCategoryAndIsDeletedFalse(trimmedName, category)) {
            throw new DuplicateRecordException(
                    "Component with name '" + trimmedName + "' already exists under this Category.");
        }

        Component entity = Component.builder()
                .category(category)
                .name(trimmedName)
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

        Category category = categoryRepository.findByIdAndIsDeletedFalse(request.getCategoryId())
                .orElseThrow(() -> new RuntimeException("Category not found with id: " + request.getCategoryId()));

        String trimmedName = request.getName() != null ? request.getName().trim() : null;

        if (trimmedName != null
                && repository.existsByNameIgnoreCaseAndCategoryAndIsDeletedFalseAndIdNot(trimmedName, category, id)) {
            throw new IllegalArgumentException(
                    "Another component with name '" + trimmedName + "' already exists under this Category.");
        }

        entity.setCategory(category);
        entity.setName(trimmedName);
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
                .categoryId(entity.getCategory().getId())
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