package com.foodbridge.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "distributionRecords")
public class DistributionRecord {

    @Id
    private String id;

    @Indexed
    private String ngoId;
    private String ngoName;

    private String title;
    private String location;
    private Instant scheduleDateTime;
    private int portionsAvailable;
    private String notes;
    private String status = "SCHEDULED";

    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getNgoId() { return ngoId; }
    public void setNgoId(String ngoId) { this.ngoId = ngoId; }
    public String getNgoName() { return ngoName; }
    public void setNgoName(String ngoName) { this.ngoName = ngoName; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public Instant getScheduleDateTime() { return scheduleDateTime; }
    public void setScheduleDateTime(Instant scheduleDateTime) { this.scheduleDateTime = scheduleDateTime; }
    public int getPortionsAvailable() { return portionsAvailable; }
    public void setPortionsAvailable(int portionsAvailable) { this.portionsAvailable = portionsAvailable; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
