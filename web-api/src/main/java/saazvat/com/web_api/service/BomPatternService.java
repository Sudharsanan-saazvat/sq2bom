package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.BomPatternDto;
import saazvat.com.web_api.exception.DuplicateRecordException;
import saazvat.com.web_api.model.BomConfig;
import saazvat.com.web_api.model.BomPattern;
import saazvat.com.web_api.model.MisysPartNumber;
import saazvat.com.web_api.model.UnitFamily;
import saazvat.com.web_api.repository.BomConfigRepository;
import saazvat.com.web_api.repository.BomPatternRepository;
import saazvat.com.web_api.repository.MisysPartNumberRepository;
import saazvat.com.web_api.repository.UnitFamilyRepository;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class BomPatternService {

        private final BomPatternRepository repository;
        private final UnitFamilyRepository unitFamilyRepository;
        private final BomConfigRepository bomConfigRepository;
        private final MisysPartNumberRepository misysPartNumberRepository;

        public BomPatternService(BomPatternRepository repository, UnitFamilyRepository unitFamilyRepository,
                        BomConfigRepository bomConfigRepository, MisysPartNumberRepository misysPartNumberRepository) {
                this.repository = repository;
                this.unitFamilyRepository = unitFamilyRepository;
                this.bomConfigRepository = bomConfigRepository;
                this.misysPartNumberRepository = misysPartNumberRepository;
        }

        // ✅ Create
        // ✅ Create with Composite Duplicate Check
        public BomPatternDto.Response create(BomPatternDto.Request request) {

                UnitFamily unitFamily = unitFamilyRepository.findByIdAndIsDeletedFalse(request.getUnitFamilyId())
                                .orElseThrow(() -> new RuntimeException(
                                                "Unit Family not found with id: " + request.getUnitFamilyId()));

                BomConfig bomConfig = bomConfigRepository.findByIdAndIsDeletedFalse(request.getBomConfigId())
                                .orElseThrow(() -> new RuntimeException(
                                                "BOM Config not found with id: " + request.getBomConfigId()));

                MisysPartNumber misysPartNumber = misysPartNumberRepository
                                .findByIdAndIsDeletedFalse(request.getMisysPartNumberId())
                                .orElseThrow(() -> new RuntimeException("Misys Part Number not found with id: "
                                                + request.getMisysPartNumberId()));

                if (repository.existsByUnitFamilyAndBomConfigAndMisysPartNumberAndIsDeletedFalse(unitFamily, bomConfig,
                                misysPartNumber)) {
                        throw new IllegalArgumentException(
                                        "A BOM Pattern with this exact combination of Unit Family, BOM Config, and Misys Part Number already exists.");
                }

                BomPattern entity = BomPattern.builder()
                                .unitFamily(unitFamily)
                                .bomConfig(bomConfig)
                                .misysPartNumber(misysPartNumber)
                                .createdBy(request.getRequestedBy())
                                .build();

                return mapToDTO(repository.save(entity));
        }

        // ✅ Get All
        public List<BomPatternDto.Response> getAll() {
                return repository.findByIsDeletedFalse()
                                .stream()
                                .map(this::mapToDTO)
                                .toList();
        }

        // ✅ Get By Id
        public BomPatternDto.Response getById(UUID id) {

                BomPattern entity = repository.findByIdAndIsDeletedFalse(id)
                                .orElseThrow(() -> new RuntimeException("BOM Pattern not found with id: " + id));

                return mapToDTO(entity);
        }

        // ✅ Update
        public BomPatternDto.Response update(UUID id, BomPatternDto.Request request) {

                BomPattern entity = repository.findByIdAndIsDeletedFalse(id)
                                .orElseThrow(() -> new RuntimeException("BOM Pattern not found with id: " + id));

                UnitFamily unitFamily = unitFamilyRepository.findByIdAndIsDeletedFalse(request.getUnitFamilyId())
                                .orElseThrow(() -> new RuntimeException(
                                                "Unit Family not found with id: " + request.getUnitFamilyId()));

                BomConfig bomConfig = bomConfigRepository.findByIdAndIsDeletedFalse(request.getBomConfigId())
                                .orElseThrow(() -> new RuntimeException(
                                                "BOM Config not found with id: " + request.getBomConfigId()));

                MisysPartNumber misysPartNumber = misysPartNumberRepository
                                .findByIdAndIsDeletedFalse(request.getMisysPartNumberId())
                                .orElseThrow(() -> new RuntimeException("Misys Part Number not found with id: "
                                                + request.getMisysPartNumberId()));

                if (repository.existsByUnitFamilyAndBomConfigAndMisysPartNumberAndIsDeletedFalseAndIdNot(unitFamily,
                                bomConfig, misysPartNumber, id)) {
                        throw new DuplicateRecordException(
                                        "Another BOM Pattern with this exact combination of Unit Family, BOM Config, and Misys Part Number already exists.");
                }

                entity.setUnitFamily(unitFamily);
                entity.setBomConfig(bomConfig);
                entity.setMisysPartNumber(misysPartNumber);
                entity.setModifiedBy(request.getRequestedBy());

                return mapToDTO(repository.save(entity));
        }

        // ✅ Soft Delete
        public void delete(UUID id, String deletedBy) {

                BomPattern entity = repository.findByIdAndIsDeletedFalse(id)
                                .orElseThrow(() -> new RuntimeException("BOM Pattern not found with id: " + id));

                entity.setDeleted(true);
                entity.setDeletedBy(deletedBy);
                entity.setDeletedOn(LocalDateTime.now());

                repository.save(entity);
        }

        private BomPatternDto.Response mapToDTO(BomPattern entity) {
                return BomPatternDto.Response.builder()
                                .id(entity.getId())
                                .unitFamilyId(entity.getUnitFamily() != null ? entity.getUnitFamily().getId() : null)
                                .bomConfigId(entity.getBomConfig() != null ? entity.getBomConfig().getId() : null)
                                .misysPartNumberId(entity.getMisysPartNumber() != null
                                                ? entity.getMisysPartNumber().getId()
                                                : null)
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