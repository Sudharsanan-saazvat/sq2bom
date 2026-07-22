package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.RoutingDto;
import saazvat.com.web_api.exception.DuplicateRecordException;
import saazvat.com.web_api.model.Routing;
import saazvat.com.web_api.repository.RoutingRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class RoutingService {

    private final RoutingRepository repository;

    public RoutingService(RoutingRepository repository) {
        this.repository = repository;
    }

    public RoutingDto.Response create(RoutingDto.Request request) {

        String trimmedName = request.getName() != null ? request.getName().trim() : null;

        if (trimmedName != null && repository.existsByNameIgnoreCaseAndIsDeletedFalse(trimmedName)) {
            // Throws DuplicateRecordException -> Triggers HTTP 409 Conflict via
            // GlobalExceptionHandler
            throw new DuplicateRecordException("Routing with name '" + trimmedName + "' already exists.");
        }

        Routing entity = Routing.builder()
                .name(trimmedName)
                .createdBy(request.getRequestedBy())
                .build();

        return mapToDTO(repository.save(entity));
    }

    public List<RoutingDto.Response> getAll() {
        return repository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    public RoutingDto.Response getById(UUID id) {
        Routing entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Routing not found"));
        return mapToDTO(entity);
    }

    public RoutingDto.Response update(UUID id, RoutingDto.Request request) {
        Routing entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Routing not found with id: " + id));

        String trimmedName = request.getName() != null ? request.getName().trim() : null;

        if (trimmedName != null && repository.existsByNameIgnoreCaseAndIsDeletedFalseAndIdNot(trimmedName, id)) {
            throw new IllegalArgumentException("Another routing with name '" + trimmedName + "' already exists.");
        }

        entity.setName(trimmedName);
        entity.setModifiedBy(request.getRequestedBy());

        return mapToDTO(repository.save(entity));
    }

    public void delete(UUID id, String deletedBy) {
        Routing entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Routing not found"));

        entity.setDeleted(true);
        entity.setDeletedBy(deletedBy);
        entity.setDeletedOn(LocalDateTime.now());

        repository.save(entity);
    }

    private RoutingDto.Response mapToDTO(Routing entity) {
        return RoutingDto.Response.builder()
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