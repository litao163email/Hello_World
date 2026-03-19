package com.shenzhen.footprint.dto;

import lombok.Data;

@Data
public class LoginResponse {
    private String token;
    private UserDTO user;
    private String message;
    
    public static LoginResponse success(String token, UserDTO user) {
        LoginResponse response = new LoginResponse();
        response.setToken(token);
        response.setUser(user);
        response.setMessage("登录成功");
        return response;
    }
    
    public static LoginResponse error(String message) {
        LoginResponse response = new LoginResponse();
        response.setMessage(message);
        return response;
    }
}
