package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.MisysPartSetDto;
import saazvat.com.web_api.model.MisysPartSet;
import saazvat.com.web_api.repository.MisysPartSetRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class MisysPartSetService {

    private final MisysPartSetRepository repository;

    public MisysPartSetService(MisysPartSetRepository repository) {
        this.repository = repository;
    }

    public MisysPartSetDto.Response create(MisysPartSetDto.Request request) {

        MisysPartSet entity = MisysPartSet.builder()
                .componentId(request.getComponentId())
                .misysPartId(request.getMisysPartId())
                .uom(request.getUom())
                .quantity(request.getQuantity())
                .routingId(request.getRoutingId())
                .createdBy(request.getRequestedBy())
                .build();

        return mapToDTO(repository.save(entity));
    }

    public List<MisysPartSetDto.Response> getAll() {
        return repository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    public MisysPartSetDto.Response getById(UUID id) {

        MisysPartSet entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Misys Part Set not found"));

        return mapToDTO(entity);
    }

    public MisysPartSetDto.Response update(UUID id, MisysPartSetDto.Request request) {

        MisysPartSet entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Misys Part Set not found"));

        entity.setComponentId(request.getComponentId());
        entity.setMisysPartId(request.getMisysPartId());
        entity.setUom(request.getUom());
        entity.setQuantity(request.getQuantity());
        entity.setRoutingId(request.getRoutingId());
        entity.setModifiedBy(request.getRequestedBy());

        return mapToDTO(repository.save(entity));
    }

    public void delete(UUID id, String deletedBy) {

        MisysPartSet entity = repository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Misys Part Set not found"));

        entity.setDeleted(true);
        entity.setDeletedBy(deletedBy);
        entity.setDeletedOn(LocalDateTime.now());

        repository.save(entity);
    }

    private MisysPartSetDto.Response mapToDTO(MisysPartSet entity) {
        return MisysPartSetDto.Response.builder()
                .id(entity.getId())
                .componentId(entity.getComponentId())
                .misysPartId(entity.getMisysPartId())
                .uom(entity.getUom())
                .quantity(entity.getQuantity())
                .routingId(entity.getRoutingId())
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