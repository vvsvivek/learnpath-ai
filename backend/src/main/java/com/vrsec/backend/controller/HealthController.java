package com.vrsec.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Lightweight application liveness and database readiness endpoints for Render
 * and external monitoring. Strictly read-only and never exposes credentials or internals.
 */
@RestController
@CrossOrigin(origins = "*")
public class HealthController {

    @Autowired(required = false)
    private DataSource dataSource;

    @GetMapping({"/api/health", "/health"})
    public ResponseEntity<Map<String, Object>> liveness() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", "UP");
        body.put("service", "learnpath-ai-backend");
        body.put("timestamp", Instant.now().toString());
        return ResponseEntity.ok(body);
    }

    @GetMapping({"/api/health/db", "/health/db"})
    public ResponseEntity<Map<String, Object>> databaseReadiness() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("service", "learnpath-ai-backend");
        body.put("timestamp", Instant.now().toString());

        if (dataSource == null) {
            body.put("status", "DOWN");
            body.put("database", "UNCONFIGURED");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
        }

        long startMs = System.currentTimeMillis();
        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement()) {
            try {
                stmt.setQueryTimeout(5);
            } catch (Exception ignored) {
                // H2 or certain drivers may not implement setQueryTimeout identically
            }
            try (ResultSet rs = stmt.executeQuery("SELECT 1")) {
                if (rs.next()) {
                    long latencyMs = System.currentTimeMillis() - startMs;
                    body.put("status", "UP");
                    body.put("database", "UP");
                    body.put("latencyMs", latencyMs);
                    return ResponseEntity.ok(body);
                }
            }
            body.put("status", "DOWN");
            body.put("database", "DOWN");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
        } catch (Exception ex) {
            body.put("status", "DOWN");
            body.put("database", "DOWN");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
        }
    }
}
