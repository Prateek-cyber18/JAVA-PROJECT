package com.example.ems.controller;

import com.example.ems.model.Leave;
import com.example.ems.repository.LeaveRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/leaves")
@CrossOrigin(origins = "*")
public class LeaveController {

    private final LeaveRepository repo;

    public LeaveController(LeaveRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public ResponseEntity<List<Leave>> getAll() {
        return ResponseEntity.ok(repo.findAll());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Leave payload) {
        if (payload.getStatus() == null) payload.setStatus("Pending");
        Leave saved = repo.save(payload);
        return ResponseEntity.status(201).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable String id, @RequestBody Leave payload) {
        Optional<Leave> opt = repo.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();
        Leave existing = opt.get();
        existing.setEmployeeId(payload.getEmployeeId());
        existing.setType(payload.getType());
        existing.setFromDate(payload.getFromDate());
        existing.setToDate(payload.getToDate());
        existing.setReason(payload.getReason());
        existing.setStatus(payload.getStatus());
        Leave saved = repo.save(existing);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable String id) {
        if (!repo.existsById(id)) return ResponseEntity.notFound().build();
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
