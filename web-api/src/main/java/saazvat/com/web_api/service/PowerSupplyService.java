package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.PowerSupplyDto;
import saazvat.com.web_api.model.PowerSupply;
import saazvat.com.web_api.repository.PowerSupplyRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class PowerSupplyService {

    private final PowerSupplyRepository repository;

    public PowerSupplyService(PowerSupplyRepository repository) {
        this.repository = repository;
    }

    public PowerSupplyDto.Response create(PowerSupplyDto.Request request) {

        String trimmedName = request.getName() != null ? request.getName().trim() : null;

        if (trimmedName != null && repository.existsByNameIgnoreCaseAndIsDeletedFalse(trimmedName)) {
            throw new IllegalArgumentException("Power Supply with name '" + trimmedName + "' already exists.");
        }

        PowerSupply entity = PowerSupply.builder()
                .name(trimmedName)
                .createdBy(request.getRequestedBy())
                .build();

        return mapToDTO(repository.save(entity));
    }

    public List<PowerSupplyDto.Response> getAll() {
        return repository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    public PowerSupplyDto.Response getById(UUID id) {
        PowerSupply entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Power Supply not found with id: " + id));

        return mapToDTO(entity);
    }

    public PowerSupplyDto.Response update(UUID id, PowerSupplyDto.Request request) {
        PowerSupply entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Power Supply not found with id: " + id));

        String trimmedName = request.getName() != null ? request.getName().trim() : null;

        if (trimmedName != null && repository.existsByNameIgnoreCaseAndIsDeletedFalseAndIdNot(trimmedName, id)) {
            throw new IllegalArgumentException("Another Power Supply with name '" + trimmedName + "' already exists.");
        }

        entity.setName(trimmedName);
        entity.setModifiedBy(request.getRequestedBy());

        return mapToDTO(repository.save(entity));
    }

    public void delete(UUID id, String deletedBy) {
        PowerSupply entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Power Supply not found with id: " + id));

        entity.setDeleted(true);
        entity.setDeletedBy(deletedBy);
        entity.setDeletedOn(LocalDateTime.now());

        repository.save(entity);
    }

    private PowerSupplyDto.Response mapToDTO(PowerSupply entity) {
        return PowerSupplyDto.Response.builder()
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