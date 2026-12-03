package com.foodbridge.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "receivers")
public class ReceiverRequest {

    @Id
    private String id;

    @Indexed
    private String receiverId;

    @Indexed
    private String distributionId;
    private String distributionTitle;
    private String ngoId;
    private String ngoName;

    private int portionsRequested = 1;
    private String notes;
    private String status = "REGISTERED";

    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getReceiverId() { return receiverId; }
    public void setReceiverId(String receiverId) { this.receiverId = receiverId; }
    public String getDistributionId() { return distributionId; }
    public void setDistributionId(String distributionId) { this.distributionId = distributionId; }
    public String getDistributionTitle() { return distributionTitle; }
    public void setDistributionTitle(String distributionTitle) { this.distributionTitle = distributionTitle; }
    public String getNgoId() { return ngoId; }
    public void setNgoId(String ngoId) { this.ngoId = ngoId; }
    public String getNgoName() { return ngoName; }
    public void setNgoName(String ngoName) { this.ngoName = ngoName; }
    public int getPortionsRequested() { return portionsRequested; }
    public void setPortionsRequested(int portionsRequested) { this.portionsRequested = portionsRequested; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
