package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.UnitFamilyDto;
import saazvat.com.web_api.model.Model;
import saazvat.com.web_api.model.PowerSupply;
import saazvat.com.web_api.model.Size;
import saazvat.com.web_api.model.UnitFamily;
import saazvat.com.web_api.repository.ModelRepository;
import saazvat.com.web_api.repository.PowerSupplyRepository;
import saazvat.com.web_api.repository.SizeRepository;
import saazvat.com.web_api.repository.UnitFamilyRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class UnitFamilyService {

    private final ModelRepository modelRepository;
    private final SizeRepository sizeRepository;
    private final PowerSupplyRepository powerSupplyRepository; 
    private final UnitFamilyRepository repository;

    public UnitFamilyService(UnitFamilyRepository repository, ModelRepository modelRepository, SizeRepository sizeRepository, PowerSupplyRepository powerSupplyRepository) {
        this.repository = repository;
        this.modelRepository = modelRepository;
        this.sizeRepository = sizeRepository;
        this.powerSupplyRepository = powerSupplyRepository;
    }

    // ✅ Create
    public UnitFamilyDto.Response create(UnitFamilyDto.Request request) {
        Model model = modelRepository.findByIdAndIsDeletedFalse(request.getModelId())
                .orElseThrow(() -> new RuntimeException("Model not found with id: " + request.getModelId()));
        Size size = sizeRepository.findByIdAndIsDeletedFalse(request.getSizeId())
                .orElseThrow(() -> new RuntimeException("Size not found with id: " + request.getSizeId()));
        PowerSupply powerSupply = powerSupplyRepository.findByIdAndIsDeletedFalse(request.getPowerSupplyId())
                .orElseThrow(() -> new RuntimeException("Power Supply not found with id: " + request.getPowerSupplyId()));
        UnitFamily entity = UnitFamily.builder()
                .model(model)
                .size(size)
                .refrigerant(request.getRefrigerant())
                .powerSupply(powerSupply)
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

        Model model = modelRepository.findByIdAndIsDeletedFalse(request.getModelId())
                .orElseThrow(() -> new RuntimeException("Model not found with id: " + request.getModelId()));
        Size size = sizeRepository.findByIdAndIsDeletedFalse(request.getSizeId())
                .orElseThrow(() -> new RuntimeException("Size not found with id: " + request.getSizeId()));
        PowerSupply powerSupply = powerSupplyRepository.findByIdAndIsDeletedFalse(request.getPowerSupplyId())
                .orElseThrow(() -> new RuntimeException("Power Supply not found with id: " + request.getPowerSupplyId()));

        entity.setModel(model);
        entity.setSize(size);
        entity.setRefrigerant(request.getRefrigerant());
        entity.setPowerSupply(powerSupply);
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
        Model model = modelRepository.findByIdAndIsDeletedFalse(entity.getModel().getId())
                .orElseThrow(() -> new RuntimeException("Model not found with id: " + entity.getModel().getId()));
        Size size = sizeRepository.findByIdAndIsDeletedFalse(entity.getSize().getId())
                .orElseThrow(() -> new RuntimeException("Size not found with id: " + entity.getSize().getId()));
        PowerSupply powerSupply = powerSupplyRepository.findByIdAndIsDeletedFalse(entity.getPowerSupply().getId())
                .orElseThrow(() -> new RuntimeException("Power Supply not found with id: " + entity.getPowerSupply().getId()));

        return UnitFamilyDto.Response.builder()
                .id(entity.getId())
                .modelId(model.getId())
                .sizeId(size.getId())
                .refrigerant(entity.getRefrigerant())
                .powerSupplyId(powerSupply.getId())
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