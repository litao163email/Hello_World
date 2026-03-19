package com.shenzhen.footprint.service;

import com.shenzhen.footprint.entity.Footprint;
import com.shenzhen.footprint.repository.FootprintRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FootprintService {
    
    private final FootprintRepository footprintRepository;
    
    public List<Footprint> findAll() {
        return footprintRepository.findAll();
    }
    
    public List<Footprint> findByUserId(Long userId) {
        return footprintRepository.findByUserIdOrderByDateDesc(userId);
    }
    
    public Footprint findById(Long id) {
        return footprintRepository.findById(id).orElse(null);
    }
    
    @Transactional
    public Footprint save(Footprint footprint) {
        if (footprint.getDate() == null) {
            footprint.setDate(LocalDateTime.now());
        }
        return footprintRepository.save(footprint);
    }
    
    @Transactional
    public void deleteById(Long id) {
        footprintRepository.deleteById(id);
    }
    
    @Transactional
    public Footprint update(Long id, Footprint footprint) {
        Footprint existing = footprintRepository.findById(id).orElse(null);
        if (existing != null) {
            existing.setName(footprint.getName());
            existing.setRating(footprint.getRating());
            existing.setComment(footprint.getComment());
            existing.setDate(LocalDateTime.now());
            return footprintRepository.save(existing);
        }
        return null;
    }
}
