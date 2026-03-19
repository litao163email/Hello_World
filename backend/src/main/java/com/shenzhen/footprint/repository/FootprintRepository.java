package com.shenzhen.footprint.repository;

import com.shenzhen.footprint.entity.Footprint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FootprintRepository extends JpaRepository<Footprint, Long> {
    List<Footprint> findByUserId(Long userId);
    List<Footprint> findByUserIdOrderByDateDesc(Long userId);
}
