package com.foodbridge.service;

import com.foodbridge.dto.PlatformDtos.CreateDistributionPayload;
import com.foodbridge.dto.PlatformDtos.ReceiverInterestPayload;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.model.DistributionRecord;
import com.foodbridge.model.ReceiverRequest;
import com.foodbridge.model.User;
import com.foodbridge.repository.DistributionRecordRepository;
import com.foodbridge.repository.ReceiverRequestRepository;
import org.springframework.stereotype.Service;

import com.foodbridge.exception.BadRequestException;
import java.time.Instant;
import java.util.List;

@Service
public class ReceiverDistributionService {

    private final DistributionRecordRepository distributionRepository;
    private final ReceiverRequestRepository receiverRequestRepository;

    public ReceiverDistributionService(
            DistributionRecordRepository distributionRepository,
            ReceiverRequestRepository receiverRequestRepository) {
        this.distributionRepository = distributionRepository;
        this.receiverRequestRepository = receiverRequestRepository;
    }

    public List<DistributionRecord> listDistributions() {
        Instant now = Instant.now();
        return distributionRepository.findAllByOrderByScheduleDateTimeAsc().stream()
                .filter(d -> d.getScheduleDateTime() != null && d.getScheduleDateTime().isAfter(now))
                .toList();
    }

    public DistributionRecord createDistribution(CreateDistributionPayload payload, User ngo) {
        if (!payload.scheduleDateTime().isAfter(Instant.now())) {
            throw new BadRequestException("Choose a future distribution time");
        }
        DistributionRecord record = new DistributionRecord();
        record.setNgoId(ngo.getId());
        record.setNgoName(ngo.getOrganizationName() != null && !ngo.getOrganizationName().isBlank()
                ? ngo.getOrganizationName()
                : ngo.getName());
        record.setTitle(payload.title().trim());
        record.setLocation(payload.location().trim());
        record.setScheduleDateTime(payload.scheduleDateTime());
        record.setPortionsAvailable(payload.portionsAvailable());
        record.setNotes(payload.notes());
        return distributionRepository.save(record);
    }

    public ReceiverRequest registerInterest(ReceiverInterestPayload payload, User receiver) {
        DistributionRecord dist = distributionRepository.findById(payload.distributionId())
                .orElseThrow(() -> new ResourceNotFoundException("Distribution schedule not found"));

        if (!dist.getScheduleDateTime().isAfter(Instant.now())) {
            throw new BadRequestException("This distribution has already started");
        }
        if (payload.portionsRequested() > dist.getPortionsAvailable()) {
            throw new BadRequestException("Requested portions exceed the available quantity");
        }
        ReceiverRequest req = new ReceiverRequest();
        // Store only receiver's ObjectId reference; never expose receiver PII publicly.
        req.setReceiverId(receiver.getId());
        req.setDistributionId(dist.getId());
        req.setDistributionTitle(dist.getTitle());
        req.setNgoId(dist.getNgoId());
        req.setNgoName(dist.getNgoName());
        req.setPortionsRequested(payload.portionsRequested());
        req.setNotes(payload.notes());
        req.setStatus("REGISTERED");
        return receiverRequestRepository.save(req);
    }

    public List<ReceiverRequest> getMyReceiverRequests(User receiver) {
        return receiverRequestRepository.findByReceiverIdOrderByCreatedAtDesc(receiver.getId());
    }
}
