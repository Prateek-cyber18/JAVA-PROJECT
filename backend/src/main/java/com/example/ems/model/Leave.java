package com.example.ems.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "leaves")
public class Leave {
    @Id
    private String id;
    private String employeeId;
    private String type;
    private String fromDate;
    private String toDate;
    private String reason;
    private String status; // Pending, Approved, Rejected

    public Leave() {}

    public Leave(String id, String employeeId, String type, String fromDate, String toDate, String reason, String status) {
        this.id = id; this.employeeId = employeeId; this.type = type; this.fromDate = fromDate; this.toDate = toDate; this.reason = reason; this.status = status;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getEmployeeId() { return employeeId; }
    public void setEmployeeId(String employeeId) { this.employeeId = employeeId; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getFromDate() { return fromDate; }
    public void setFromDate(String fromDate) { this.fromDate = fromDate; }

    public String getToDate() { return toDate; }
    public void setToDate(String toDate) { this.toDate = toDate; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
