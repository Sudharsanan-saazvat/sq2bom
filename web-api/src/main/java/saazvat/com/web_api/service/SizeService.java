package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.SizeDto;
import saazvat.com.web_api.model.Size;
import saazvat.com.web_api.repository.SizeRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class SizeService {

    private final SizeRepository sizeRepository;

    public SizeService(SizeRepository sizeRepository) {
        this.sizeRepository = sizeRepository;
    }

    public SizeDto.Response createSize(SizeDto.Request request) {
        Size entity = Size.builder()
                .name(request.getName())
                .createdBy(request.getRequestedBy())
                .build();

        Size saved = sizeRepository.save(entity);
        return mapToResponseDTO(saved);
    }

    public List<SizeDto.Response> getAllSizes() {
        return sizeRepository.findByIsDeletedFalse().stream()
                .map(this::mapToResponseDTO)
                .toList();
    }

    public SizeDto.Response getSizeById(UUID id) {
        Size entity = sizeRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Size not found with id: " + id));
        return mapToResponseDTO(entity);
    }

    public SizeDto.Response updateSize(UUID id, SizeDto.Request request) {
        Size entity = sizeRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Size not found with id: " + id));

        entity.setName(request.getName());
        entity.setModifiedBy(request.getRequestedBy());

        return mapToResponseDTO(sizeRepository.save(entity));
    }

    public void deleteSize(UUID id, String deletedBy) {
        Size entity = sizeRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Size not found with id: " + id));

        entity.setDeleted(true);
        entity.setDeletedOn(LocalDateTime.now());
        entity.setDeletedBy(deletedBy);
        sizeRepository.save(entity);
    }

    private SizeDto.Response mapToResponseDTO(Size entity) {
        return SizeDto.Response.builder()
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