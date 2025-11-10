package com.example.ems.controller;

import com.example.ems.model.Employee;
import com.example.ems.repository.EmployeeRepository;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/employees")
@CrossOrigin(origins = "http://localhost:3000")
public class EmployeeController {

    private final EmployeeRepository repo;

    public EmployeeController(EmployeeRepository repo) {
        this.repo = repo;
    }

    // GET all employees
    @GetMapping
    public List<Employee> all() {
        return repo.findAll();
    }

    // GET employee by ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getOne(@PathVariable String id) {
        Optional<Employee> emp = repo.findById(id);
        return emp.map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    // CREATE new employee
    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody Employee employee) {
        if (repo.findByEmail(employee.getEmail()).isPresent()) {
            return ResponseEntity.badRequest().body("Employee with this email already exists");
        }
        Employee saved = repo.save(employee);
        return ResponseEntity.ok(saved);
    }

    // UPDATE employee
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable String id, @Valid @RequestBody Employee payload) {
        Optional<Employee> existingOpt = repo.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Employee existing = existingOpt.get();

        repo.findByEmail(payload.getEmail()).ifPresent(other -> {
            if (!other.getId().equals(id)) {
                throw new IllegalArgumentException("Email already used by another employee");
            }
        });

        existing.setName(payload.getName());
        existing.setEmail(payload.getEmail());
        existing.setPosition(payload.getPosition());
        existing.setSalary(payload.getSalary());

        Employee saved = repo.save(existing);
        return ResponseEntity.ok(saved);
    }

    // DELETE employee
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable String id) {
        if (!repo.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // Handle validation errors
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(ex.getMessage());
    }
}
