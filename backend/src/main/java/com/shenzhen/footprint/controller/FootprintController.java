package com.shenzhen.footprint.controller;

import com.shenzhen.footprint.entity.Footprint;
import com.shenzhen.footprint.entity.User;
import com.shenzhen.footprint.service.FootprintService;
import com.shenzhen.footprint.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Base64;
import java.util.List;

@RestController
@RequestMapping("/api/footprints")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
public class FootprintController {
    
    private final FootprintService footprintService;
    private final UserService userService;
    
    @GetMapping
    public ResponseEntity<List<Footprint>> getAllFootprints() {
        List<Footprint> footprints = footprintService.findAll();
        // 填充用户信息
        for (Footprint fp : footprints) {
            User user = userService.getUserById(fp.getUserId());
            if (user != null) {
                fp.setUsername(user.getUsername());
                fp.setNickname(user.getNickname());
                fp.setAvatar(user.getAvatar());
            }
        }
        return ResponseEntity.ok(footprints);
    }
    
    @GetMapping("/my")
    public ResponseEntity<List<Footprint>> getMyFootprints(HttpServletRequest request) {
        Long userId = getUserIdFromRequest(request);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        List<Footprint> footprints = footprintService.findByUserId(userId);
        for (Footprint fp : footprints) {
            User user = userService.getUserById(fp.getUserId());
            if (user != null) {
                fp.setUsername(user.getUsername());
                fp.setNickname(user.getNickname());
                fp.setAvatar(user.getAvatar());
            }
        }
        return ResponseEntity.ok(footprints);
    }
    
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Footprint>> getUserFootprints(@PathVariable Long userId) {
        List<Footprint> footprints = footprintService.findByUserId(userId);
        User user = userService.getUserById(userId);
        if (user != null) {
            for (Footprint fp : footprints) {
                fp.setUsername(user.getUsername());
                fp.setNickname(user.getNickname());
                fp.setAvatar(user.getAvatar());
            }
        }
        return ResponseEntity.ok(footprints);
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<Footprint> getFootprintById(@PathVariable Long id) {
        Footprint footprint = footprintService.findById(id);
        if (footprint == null) {
            return ResponseEntity.notFound().build();
        }
        User user = userService.getUserById(footprint.getUserId());
        if (user != null) {
            footprint.setUsername(user.getUsername());
            footprint.setNickname(user.getNickname());
            footprint.setAvatar(user.getAvatar());
        }
        return ResponseEntity.ok(footprint);
    }
    
    @PostMapping
    public ResponseEntity<Footprint> createFootprint(HttpServletRequest request, @RequestBody Footprint footprint) {
        Long userId = getUserIdFromRequest(request);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        footprint.setUserId(userId);
        Footprint saved = footprintService.save(footprint);
        
        // 填充用户信息
        User user = userService.getUserById(userId);
        if (user != null) {
            saved.setUsername(user.getUsername());
            saved.setNickname(user.getNickname());
            saved.setAvatar(user.getAvatar());
        }
        return ResponseEntity.ok(saved);
    }
    
    @PutMapping("/{id}")
    public ResponseEntity<Footprint> updateFootprint(HttpServletRequest request, @PathVariable Long id, @RequestBody Footprint footprint) {
        Long userId = getUserIdFromRequest(request);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        Footprint existing = footprintService.findById(id);
        if (existing == null || !existing.getUserId().equals(userId)) {
            return ResponseEntity.status(403).build();
        }
        
        Footprint updated = footprintService.update(id, footprint);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        
        User user = userService.getUserById(userId);
        if (user != null) {
            updated.setUsername(user.getUsername());
            updated.setNickname(user.getNickname());
            updated.setAvatar(user.getAvatar());
        }
        return ResponseEntity.ok(updated);
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFootprint(HttpServletRequest request, @PathVariable Long id) {
        Long userId = getUserIdFromRequest(request);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        Footprint existing = footprintService.findById(id);
        if (existing == null || !existing.getUserId().equals(userId)) {
            return ResponseEntity.status(403).build();
        }
        
        footprintService.deleteById(id);
        return ResponseEntity.ok().build();
    }
    
    private Long getUserIdFromRequest(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return null;
        }
        try {
            String token = authHeader.substring(7);
            String decoded = new String(Base64.getDecoder().decode(token));
            return Long.parseLong(decoded.split(":")[0]);
        } catch (Exception e) {
            return null;
        }
    }
}
