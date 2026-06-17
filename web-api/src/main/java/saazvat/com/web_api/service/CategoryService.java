package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.CategoryDto;
import saazvat.com.web_api.model.Category;
import saazvat.com.web_api.repository.CategoryRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class CategoryService {

    private final CategoryRepository repository;

    public CategoryService(CategoryRepository repository) {
        this.repository = repository;
    }

    public CategoryDto.Response create(CategoryDto.Request request) {
        Category entity = Category.builder()
                .name(request.getName())
                .description(request.getDescription())
                .createdBy(request.getRequestedBy())
                .build();

        return mapToDto(repository.save(entity));
    }

    public List<CategoryDto.Response> getAll() {
        return repository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToDto)
                .toList();
    }

    public CategoryDto.Response getById(UUID id) {
        Category entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Category not found"));

        return mapToDto(entity);
    }

    public CategoryDto.Response update(UUID id, CategoryDto.Request request) {
        Category entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Category not found"));

        entity.setName(request.getName());
        entity.setDescription(request.getDescription());
        entity.setModifiedBy(request.getRequestedBy());

        return mapToDto(repository.save(entity));
    }

    public void delete(UUID id, String deletedBy) {
        Category entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Category not found"));

        entity.setDeleted(true);
        entity.setDeletedBy(deletedBy);
        entity.setDeletedOn(LocalDateTime.now());

        repository.save(entity);
    }

    private CategoryDto.Response mapToDto(Category entity) {
        return CategoryDto.Response.builder()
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