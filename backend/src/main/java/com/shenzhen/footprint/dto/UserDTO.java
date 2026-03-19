package com.shenzhen.footprint.dto;

import lombok.Data;

@Data
public class UserDTO {
    private Long id;
    private String username;
    private String nickname;
    private String avatar;
    private String bio;
    private Integer footprintCount;
    private Integer pathCount;
}
