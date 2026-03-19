package com.shenzhen.footprint.service;

import com.shenzhen.footprint.dto.LoginResponse;
import com.shenzhen.footprint.dto.RegisterRequest;
import com.shenzhen.footprint.dto.UserDTO;
import com.shenzhen.footprint.entity.Footprint;
import com.shenzhen.footprint.entity.User;
import com.shenzhen.footprint.repository.FootprintRepository;
import com.shenzhen.footprint.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {
    
    private final UserRepository userRepository;
    private final FootprintRepository footprintRepository;
    
    public LoginResponse login(String username, String password) {
        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null || !user.getPassword().equals(password)) {
            return LoginResponse.error("用户名或密码错误");
        }
        
        // 生成简单 token
        String token = Base64.getEncoder().encodeToString((user.getId() + ":" + UUID.randomUUID()).getBytes());
        
        // 更新最后登录时间
        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);
        
        return LoginResponse.success(token, toUserDTO(user.getId()));
    }
    
    @Transactional
    public LoginResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            return LoginResponse.error("用户名已存在");
        }
        
        User user = new User();
        user.setUsername(request.getUsername());
        user.setPassword(request.getPassword());
        user.setNickname(request.getNickname());
        user.setAvatar("https://api.dicebear.com/7.x/avataaars/svg?seed=" + request.getUsername());
        
        user = userRepository.save(user);
        
        String token = Base64.getEncoder().encodeToString((user.getId() + ":" + UUID.randomUUID()).getBytes());
        
        return LoginResponse.success(token, toUserDTO(user.getId()));
    }
    
    public UserDTO getUserInfo(Long userId) {
        return toUserDTO(userId);
    }
    
    public UserDTO getUserInfoByUsername(String username) {
        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) return null;
        return toUserDTO(user.getId());
    }
    
    @Transactional
    public UserDTO updateProfile(Long userId, String nickname, String bio, String avatar) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) return null;
        
        if (nickname != null) user.setNickname(nickname);
        if (bio != null) user.setBio(bio);
        if (avatar != null) user.setAvatar(avatar);
        
        userRepository.save(user);
        return toUserDTO(userId);
    }
    
    public UserDTO toUserDTO(Long userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) return null;
        
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setNickname(user.getNickname());
        dto.setAvatar(user.getAvatar());
        dto.setBio(user.getBio());
        
        // 统计足迹数量
        List<Footprint> footprints = footprintRepository.findByUserId(userId);
        dto.setFootprintCount((int) footprints.stream().filter(f -> !"path".equals(f.getType())).count());
        dto.setPathCount((int) footprints.stream().filter(f -> "path".equals(f.getType())).count());
        
        return dto;
    }
    
    public User getUserById(Long userId) {
        return userRepository.findById(userId).orElse(null);
    }
}
