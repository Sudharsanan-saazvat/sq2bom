package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.BomConfigDto;
import saazvat.com.web_api.enums.Uom;
import saazvat.com.web_api.exception.DuplicateRecordException;
import saazvat.com.web_api.model.BomConfig;
import saazvat.com.web_api.model.Component;
import saazvat.com.web_api.model.Quantity;
import saazvat.com.web_api.model.Routing;
import saazvat.com.web_api.repository.BomConfigRepository;
import saazvat.com.web_api.repository.ComponentRepository;
import saazvat.com.web_api.repository.QuantityRepository;
import saazvat.com.web_api.repository.RoutingRepository;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class BomConfigService {

        private final BomConfigRepository repository;

        private final ComponentRepository componentRepository;

        private final RoutingRepository routingRepository;

        private final QuantityRepository quantityRepository;

        public BomConfigService(BomConfigRepository repository, ComponentRepository componentRepository,
                        RoutingRepository routingRepository, QuantityRepository quantityRepository) {
                this.repository = repository;
                this.componentRepository = componentRepository;
                this.routingRepository = routingRepository;
                this.quantityRepository = quantityRepository;
        }

        // ✅ Create with Composite Duplicate Check
        // ✅ Create with Composite Duplicate Check
        public BomConfigDto.Response create(BomConfigDto.Request request) {

                Component component = componentRepository.findByIdAndIsDeletedFalse(request.getComponentId())
                                .orElseThrow(() -> new RuntimeException(
                                                "Component not found with id: " + request.getComponentId()));

                Routing routing = routingRepository.findByIdAndIsDeletedFalse(request.getRoutingId())
                                .orElseThrow(() -> new RuntimeException(
                                                "Routing not found with id: " + request.getRoutingId()));

                Quantity quantity = quantityRepository.findByIdAndIsDeletedFalse(request.getQuantity())
                                .orElseThrow(() -> new RuntimeException(
                                                "Quantity not found with id: " + request.getQuantity()));

                Uom uom = request.getUom();

                if (uom != null && repository.existsByComponentAndRoutingAndQuantityAndUomAndIsDeletedFalse(
                                component, routing, quantity, uom)) {
                        throw new DuplicateRecordException(
                                        "A BOM Configuration with this exact Component, Routing, Quantity, and UOM already exists.");
                }

                BomConfig entity = BomConfig.builder()
                                .component(component)
                                .uom(uom)
                                .quantity(quantity)
                                .routing(routing)
                                .createdBy(request.getRequestedBy())
                                .build();

                return mapToDTO(repository.save(entity));
        }

        public List<BomConfigDto.Response> getAll() {
                return repository.findByIsDeletedFalse()
                                .stream()
                                .map(this::mapToDTO)
                                .toList();
        }

        public BomConfigDto.Response getById(UUID id) {

                BomConfig entity = repository.findByIdAndIsDeletedFalse(id)
                                .orElseThrow(() -> new RuntimeException("Bom Config not found"));

                return mapToDTO(entity);
        }

        public BomConfigDto.Response update(UUID id, BomConfigDto.Request request) {

                BomConfig entity = repository.findByIdAndIsDeletedFalse(id)
                                .orElseThrow(() -> new RuntimeException("Bom Config not found with id: " + id));

                Component component = componentRepository.findByIdAndIsDeletedFalse(request.getComponentId())
                                .orElseThrow(() -> new RuntimeException(
                                                "Component not found with id: " + request.getComponentId()));

                Routing routing = routingRepository.findByIdAndIsDeletedFalse(request.getRoutingId())
                                .orElseThrow(() -> new RuntimeException(
                                                "Routing not found with id: " + request.getRoutingId()));

                Quantity quantity = quantityRepository.findByIdAndIsDeletedFalse(request.getQuantity())
                                .orElseThrow(() -> new RuntimeException(
                                                "Quantity not found with id: " + request.getQuantity()));

                Uom uom = request.getUom();

                if (uom != null && repository.existsByComponentAndRoutingAndQuantityAndUomAndIsDeletedFalseAndIdNot(
                                component, routing, quantity, uom, id)) {
                        throw new DuplicateRecordException(
                                        "Another BOM Configuration with this exact Component, Routing, Quantity, and UOM already exists.");
                }

                entity.setComponent(component);
                entity.setUom(uom);
                entity.setQuantity(quantity);
                entity.setRouting(routing);
                entity.setModifiedBy(request.getRequestedBy());

                return mapToDTO(repository.save(entity));
        }

        public void delete(UUID id, String deletedBy) {

                BomConfig entity = repository.findByIdAndIsDeletedFalse(id)
                                .orElseThrow(() -> new RuntimeException("Bom Config not found"));

                entity.setDeleted(true);
                entity.setDeletedBy(deletedBy);
                entity.setDeletedOn(LocalDateTime.now());

                repository.save(entity);
        }

        private BomConfigDto.Response mapToDTO(BomConfig entity) {
                return BomConfigDto.Response.builder()
                                .id(entity.getId())
                                .componentId(entity.getComponent().getId())
                                .uom(entity.getUom())
                                .quantity(entity.getQuantity().getId())
                                .routingId(entity.getRouting().getId())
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