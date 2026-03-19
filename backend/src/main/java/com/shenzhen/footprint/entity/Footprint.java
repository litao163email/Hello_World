package com.shenzhen.footprint.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "footprint")
public class Footprint {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false)
    private String name;
    
    @Column
    private Double lat;
    
    @Column
    private Double lng;
    
    @Column(nullable = false)
    private Integer rating;
    
    @Column(columnDefinition = "TEXT")
    private String comment;
    
    @Column(nullable = false)
    private LocalDateTime date;
    
    @Column
    private String location;
    
    @Column
    private String type;
    
    @Column(columnDefinition = "TEXT")
    private String points;
    
    @Column(nullable = false)
    private Long userId;
    
    @Transient
    private String username;
    
    @Transient
    private String nickname;
    
    @Transient
    private String avatar;
    
    @PrePersist
    protected void onCreate() {
        if (date == null) {
            date = LocalDateTime.now();
        }
    }
}
