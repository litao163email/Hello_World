<template>
  <div class="app-container">
    <!-- 背景动画 -->
    <div class="bg-animation">
      <div class="bg-orb bg-orb-1"></div>
      <div class="bg-orb bg-orb-2"></div>
      <div class="bg-orb bg-orb-3"></div>
    </div>
    
    <!-- 主应用界面（始终显示地图） -->
    <div class="main-app">
      <header class="app-header">
        <div class="header-content">
          <div class="logo">
            <span class="logo-icon">📍</span>
            <div class="logo-text">
              <h1>深圳地图足迹</h1>
              <p>记录你在深圳的每一个精彩瞬间</p>
            </div>
          </div>
          
          <div class="header-center">
            <div class="view-toggle">
              <button 
                :class="{ active: viewMode === 'all' }" 
                @click="viewMode = 'all'"
              >
                🗺️ 发现大家
              </button>
              <button 
                :class="{ active: viewMode === 'mine' }" 
                @click="viewMode = 'mine'"
              >
                👤 我的足迹
              </button>
            </div>
          </div>
          
          <div class="header-right">
            <!-- 路径规划模式控制 -->
            <div v-if="isPathMode && viewMode === 'mine'" class="path-mode-controls">
              <span class="path-info">已选择 {{ pathPoints.length }} 个点</span>
              <button @click="confirmPath" :disabled="pathPoints.length < 2" class="btn btn-primary btn-sm">
                <i class="fas fa-check"></i> 确认
              </button>
              <button @click="clearPath" class="btn btn-secondary btn-sm">
                <i class="fas fa-trash-alt"></i> 清除
              </button>
            </div>
            <!-- 路径规划按钮 -->
            <button v-if="!isPathMode && viewMode === 'mine'" @click="togglePathMode" class="btn btn-path">
              <i class="fas fa-route"></i> 路径规划
            </button>
            <!-- 地图样式选择器 -->
            <div class="map-style-selector">
              <select v-model="mapStyle" @change="changeMapStyle" class="style-select-inline">
                <option value="offline">📱 离线地图</option>
                <option value="gaode">🗺️ 高德地图</option>
                <option value="satellite">🛰️ 卫星地图</option>
                <option value="osm">🌐 OSM</option>
              </select>
            </div>
            <!-- 未登录时显示登录按钮 -->
            <button v-if="!currentUser" @click="showAuthPanel = true" class="btn btn-primary">
              登录 / 注册
            </button>
            <!-- 已登录时显示用户菜单 -->
            <div v-else class="user-menu" @click="showUserMenu = !showUserMenu">
              <img :src="currentUser.avatar" class="user-avatar" />
              <span class="user-name">{{ currentUser.nickname }}</span>
              <i class="fas fa-chevron-down"></i>
            </div>
            <div v-if="showUserMenu" class="dropdown-menu">
              <a @click="showProfileModal = true; showUserMenu = false">
                <i class="fas fa-user"></i> 个人资料
              </a>
              <a @click="viewMode = 'mine'; showUserMenu = false">
                <i class="fas fa-map-marker-alt"></i> 我的足迹
              </a>
              <a @click="logout">
                <i class="fas fa-sign-out-alt"></i> 退出登录
              </a>
            </div>
          </div>
        </div>
      </header>

      <main class="app-main">
        <div class="map-container">
          <div id="map" class="map"></div>
          
          <!-- 加载动画 -->
          <div v-if="mapLoading" class="map-loading">
            <div class="loading-spinner"></div>
            <p>地图加载中...</p>
          </div>
          
          <!-- 地图工具栏 -->
          <div class="map-toolbar">
            <button @click="zoomIn" title="放大" class="tool-btn">
              <i class="fas fa-plus"></i>
            </button>
            <button @click="zoomOut" title="缩小" class="tool-btn">
              <i class="fas fa-minus"></i>
            </button>
            <button @click="resetView" title="复位" class="tool-btn">
              <i class="fas fa-compress-arrows-alt"></i>
            </button>
          </div>
          
          <!-- 路径规划模式提示 -->
          <div v-if="isPathMode && viewMode === 'mine'" class="path-hint">
            <span>👆 点击地图添加路径点（至少2个）</span>
          </div>
          
          <!-- 筛选工具栏 -->
          <div class="filter-toolbar">
            <div class="filter-header" @click="showFilters = !showFilters">
              <span class="filter-title">
                <i class="fas fa-filter"></i> 筛选
                <span v-if="activeFilterCount > 0" class="filter-badge">{{ activeFilterCount }}</span>
              </span>
              <i :class="['fas', showFilters ? 'fa-chevron-up' : 'fa-chevron-down']"></i>
            </div>
            
            <div v-if="showFilters" class="filter-content">
              <!-- 评分筛选 -->
              <div class="filter-group">
                <label>最低评分</label>
                <div class="star-filter">
                  <span 
                    v-for="i in 5" 
                    :key="i" 
                    class="star-btn" 
                    :class="{ active: i <= filters.minRating, readonly: i > filters.minRating }"
                    @click="setMinRating(i)"
                  >★</span>
                  <button v-if="filters.minRating > 0" @click="filters.minRating = 0" class="clear-filter">清除</button>
                </div>
              </div>
              
              <!-- 时间筛选 -->
              <div class="filter-group">
                <label>时间范围</label>
                <select v-model="filters.timeRange" @change="applyFilters" class="filter-select">
                  <option value="all">全部时间</option>
                  <option value="week">最近一周</option>
                  <option value="month">最近一个月</option>
                  <option value="quarter">最近三个月</option>
                  <option value="year">最近一年</option>
                </select>
              </div>
              
              <!-- 距离筛选 -->
              <div class="filter-group">
                <label>
                  <i class="fas fa-location-arrow"></i> 距离筛选
                  <span v-if="filters.centerLat" class="center-hint">已选中心点</span>
                </label>
                <div class="distance-filter">
                  <button 
                    @click="toggleDistanceFilter" 
                    :class="['distance-btn', { active: filters.distance > 0 }]"
                  >
                    <i class="fas fa-crosshairs"></i> {{ filters.distance > 0 ? `${filters.distance}km` : '选择中心点' }}
                  </button>
                  <div v-if="filters.distance > 0" class="distance-slider">
                    <input 
                      type="range" 
                      v-model.number="filters.distance" 
                      min="1" 
                      max="50" 
                      @change="applyFilters"
                    />
                    <span>{{ filters.distance }}km</span>
                  </div>
                </div>
              </div>
              
              <!-- 用户筛选 -->
              <div class="filter-group" v-if="uniqueUsers.length > 0">
                <label>用户筛选</label>
                <div class="user-filter">
                  <div class="user-avatars">
                    <img 
                      v-for="user in uniqueUsers.slice(0, 8)" 
                      :key="user.id"
                      :src="user.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'"
                      :class="['user-avatar-filter', { active: filters.userId === user.id }]"
                      :title="user.nickname || user.username"
                      @click="toggleUserFilter(user.id)"
                    />
                    <button 
                      v-if="filters.userId" 
                      @click="filters.userId = null; applyFilters()"
                      class="clear-filter"
                    >清除</button>
                  </div>
                  <span v-if="filters.userId" class="selected-user">
                    查看 {{ getUserName(filters.userId) }} 的足迹
                  </span>
                </div>
              </div>
              
              <div class="filter-actions">
                <button @click="clearAllFilters" class="btn btn-secondary btn-sm">
                  <i class="fas fa-times"></i> 清除全部
                </button>
              </div>
            </div>
          </div>
          

        </div>

        <aside class="sidebar">
          <div class="sidebar-header">
            <h2>{{ viewMode === 'all' ? '🌍 大家的足迹' : '📌 我的足迹' }}</h2>
            <div class="stats-mini">
              <span>{{ viewMode === 'all' ? totalFootprints : myFootprints.length }} 个足迹</span>
            </div>
          </div>
          
          <div class="footprints-list">
            <div v-if="displayFootprints.length === 0" class="empty-state">
              <div class="empty-icon">🏝️</div>
              <p>还没有足迹</p>
              <p class="empty-hint">{{ viewMode === 'all' ? '成为第一个添加足迹的人吧！' : '点击地图添加你的第一个足迹吧！' }}</p>
            </div>
            
            <div 
              v-for="footprint in displayFootprints" 
              :key="footprint.id"
              class="footprint-card"
              :class="{ active: selectedId === footprint.id }"
              @click="focusFootprint(footprint)"
            >
              <div class="card-user" v-if="viewMode === 'all'">
                <img 
                  :src="footprint.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'" 
                  class="card-avatar"
                  @click.stop="goToUserProfile(footprint.userId)"
                />
                <span class="card-username">{{ footprint.nickname || footprint.username }}</span>
              </div>
              <div class="card-header">
                <span class="card-title">
                  <i class="fas" :class="footprint.type === 'path' ? 'fa-route' : 'fa-map-marker-alt'"></i> 
                  {{ footprint.name }}
                </span>
                <span class="card-date">{{ formatDate(footprint.date) }}</span>
              </div>
              <div class="card-rating">
                <span v-for="i in 5" :key="i" class="star" :class="{ filled: i <= footprint.rating }">★</span>
              </div>
              <p v-if="footprint.comment" class="card-comment">{{ footprint.comment }}</p>
              <p v-if="footprint.location" class="card-location">
                <i class="fas fa-location-arrow"></i> {{ footprint.location }}
              </p>
              <div v-if="viewMode === 'mine'" class="card-actions">
                <button @click.stop="openEditModal(footprint)" class="btn btn-sm btn-primary">
                  <i class="fas fa-edit"></i> 编辑
                </button>
                <button @click.stop="confirmDelete(footprint)" class="btn btn-sm btn-danger">
                  <i class="fas fa-trash"></i> 删除
                </button>
              </div>
            </div>
          </div>
        </aside>
      </main>

      <!-- 登录/注册面板弹窗 -->
      <div v-if="showAuthPanel" class="modal-overlay" @click.self="showAuthPanel = false">
        <div class="auth-modal">
          <button @click="showAuthPanel = false" class="close-btn auth-close">&times;</button>
          
          <div class="auth-header-center">
            <span class="logo-icon">📍</span>
            <h2>深圳地图足迹</h2>
            <p>记录你在深圳的每一个精彩瞬间</p>
          </div>
          
          <!-- 登录表单 -->
          <div v-if="authMode === 'login'" class="auth-form">
            <h3>欢迎回来</h3>
            <form @submit.prevent="handleLogin">
              <div class="form-group">
                <label>用户名</label>
                <input v-model="loginForm.username" type="text" placeholder="请输入用户名" required />
              </div>
              <div class="form-group">
                <label>密码</label>
                <input v-model="loginForm.password" type="password" placeholder="请输入密码" required />
              </div>
              <button type="submit" class="btn btn-primary btn-block">登录</button>
            </form>
            <p class="auth-switch">
              还没有账号？<a @click="authMode = 'register'" href="#">立即注册</a>
            </p>
          </div>
          
          <!-- 注册表单 -->
          <div v-else class="auth-form">
            <h3>创建账号</h3>
            <form @submit.prevent="handleRegister">
              <div class="form-group">
                <label>用户名</label>
                <input v-model="registerForm.username" type="text" placeholder="请输入用户名" required />
              </div>
              <div class="form-group">
                <label>昵称</label>
                <input v-model="registerForm.nickname" type="text" placeholder="请输入昵称" required />
              </div>
              <div class="form-group">
                <label>密码</label>
                <input v-model="registerForm.password" type="password" placeholder="请输入密码" required />
              </div>
              <button type="submit" class="btn btn-primary btn-block">注册</button>
            </form>
            <p class="auth-switch">
              已有账号？<a @click="authMode = 'login'" href="#">立即登录</a>
            </p>
          </div>
          
          <p v-if="authError" class="auth-error">{{ authError }}</p>
        </div>
      </div>

      <!-- 添加足迹弹窗 -->
      <div v-if="showAddModal" class="modal-overlay" @click.self="closeAddModal">
        <div class="modal-content">
          <div class="modal-header">
            <h2>➕ 添加足迹</h2>
            <button @click="closeAddModal" class="close-btn">&times;</button>
          </div>
          <form @submit.prevent="submitAddForm" class="modal-form">
            <div class="form-group">
              <label>📍 位置</label>
              <div class="location-display">{{ selectedLocation }}</div>
            </div>
            <div class="form-group">
              <label>✏️ 地点名称 *</label>
              <input v-model="addForm.name" type="text" placeholder="例如：深圳湾公园" required />
            </div>
            <div class="form-group">
              <label>⭐ 评分 *</label>
              <div class="star-rating">
                <span 
                  v-for="i in 5" 
                  :key="i" 
                  class="star-btn" 
                  :class="{ active: i <= addForm.rating }"
                  @click="setRating(i)"
                >★</span>
              </div>
            </div>
            <div class="form-group">
              <label>💬 评价内容</label>
              <textarea v-model="addForm.comment" placeholder="写下你的感受和体验..."></textarea>
            </div>
            <div class="form-actions">
              <button type="button" @click="closeAddModal" class="btn btn-secondary">取消</button>
              <button type="submit" class="btn btn-primary">💾 保存足迹</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 编辑足迹弹窗 -->
      <div v-if="showEditModal" class="modal-overlay" @click.self="closeEditModal">
        <div class="modal-content">
          <div class="modal-header">
            <h2>✏️ 编辑足迹</h2>
            <button @click="closeEditModal" class="close-btn">&times;</button>
          </div>
          <form @submit.prevent="submitEditForm" class="modal-form">
            <div class="form-group">
              <label>✏️ 地点名称 *</label>
              <input v-model="editForm.name" type="text" required />
            </div>
            <div class="form-group">
              <label>⭐ 评分 *</label>
              <div class="star-rating">
                <span 
                  v-for="i in 5" 
                  :key="i" 
                  class="star-btn" 
                  :class="{ active: i <= editForm.rating }"
                  @click="editForm.rating = i"
                >★</span>
              </div>
            </div>
            <div class="form-group">
              <label>💬 评价内容</label>
              <textarea v-model="editForm.comment"></textarea>
            </div>
            <div class="form-actions">
              <button type="button" @click="closeEditModal" class="btn btn-secondary">取消</button>
              <button type="submit" class="btn btn-primary">💾 保存修改</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 个人资料弹窗 -->
      <div v-if="showProfileModal" class="modal-overlay" @click.self="showProfileModal = false">
        <div class="modal-content profile-modal">
          <div class="modal-header">
            <h2>👤 个人资料</h2>
            <button @click="showProfileModal = false" class="close-btn">&times;</button>
          </div>
          <div class="modal-form">
            <div class="profile-avatar-section">
              <img :src="profileForm.avatar" class="profile-avatar-large" />
              <input v-model="profileForm.avatar" type="text" placeholder="头像URL" class="avatar-input" />
            </div>
            <div class="form-group">
              <label>用户名</label>
              <input v-model="profileForm.username" type="text" disabled />
            </div>
            <div class="form-group">
              <label>昵称</label>
              <input v-model="profileForm.nickname" type="text" placeholder="请输入昵称" />
            </div>
            <div class="form-group">
              <label>个人简介</label>
              <textarea v-model="profileForm.bio" placeholder="介绍一下自己..."></textarea>
            </div>
            <div class="form-actions">
              <button @click="saveProfile" class="btn btn-primary">💾 保存修改</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 他人主页弹窗 -->
      <div v-if="showUserProfileModal" class="modal-overlay" @click.self="showUserProfileModal = false">
        <div class="modal-content profile-modal user-profile-modal">
          <div class="modal-header">
            <h2>👤 {{ userProfile.nickname }} 的主页</h2>
            <button @click="showUserProfileModal = false" class="close-btn">&times;</button>
          </div>
          <div class="user-profile-content">
            <div class="user-profile-header">
              <img :src="userProfile.avatar" class="profile-avatar-large" />
              <div class="user-profile-info">
                <h3>{{ userProfile.nickname }}</h3>
                <p v-if="userProfile.bio" class="user-bio">{{ userProfile.bio }}</p>
                <div class="user-stats">
                  <span>📍 {{ userProfile.footprintCount }} 个足迹</span>
                  <span>🛤️ {{ userProfile.pathCount }} 条路径</span>
                </div>
              </div>
            </div>
            <div class="user-profile-footprints">
              <h4>他的足迹</h4>
              <div class="footprints-list-modal">
                <div 
                  v-for="fp in userFootprints" 
                  :key="fp.id"
                  class="footprint-card-mini"
                  @click="focusFootprint(fp); showUserProfileModal = false"
                >
                  <span class="card-title">
                    <i class="fas" :class="fp.type === 'path' ? 'fa-route' : 'fa-map-marker-alt'"></i> 
                    {{ fp.name }}
                  </span>
                  <span class="card-rating-mini">
                    <span v-for="i in 5" :key="i" class="star" :class="{ filled: i <= fp.rating }">★</span>
                  </span>
                </div>
                <p v-if="userFootprints.length === 0" class="no-data">还没有足迹</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 提示信息 -->
      <transition name="fade">
        <div v-if="toast.show" class="toast" :class="toast.type">
          {{ toast.message }}
        </div>
      </transition>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getFootprints, createFootprint, updateFootprint, deleteFootprint } from './api'

// 响应式数据
const map = ref(null)
const mapLoading = ref(true)
const mapStyle = ref('offline')
const tileLayer = ref(null)
const markers = ref([])
const footprints = ref([])
const myFootprints = ref([])
const selectedId = ref(null)
const selectedLatLng = ref(null)
const selectedLocation = ref('')

// 视图模式
const viewMode = ref('all') // 'all' 或 'mine'

// 用户相关
const currentUser = ref(null)
const authMode = ref('login')
const authError = ref('')
const showUserMenu = ref(false)
const showAuthPanel = ref(false)
const showProfileModal = ref(false)
const showUserProfileModal = ref(false)
const userProfile = ref({})
const userFootprints = ref([])

const loginForm = ref({ username: '', password: '' })
const registerForm = ref({ username: '', nickname: '', password: '' })
const profileForm = ref({ username: '', nickname: '', avatar: '', bio: '' })

// 弹窗控制
const showAddModal = ref(false)
const showEditModal = ref(false)

// 表单数据
const addForm = ref({ name: '', rating: 0, comment: '' })
const editForm = ref({ id: null, name: '', rating: 0, comment: '' })

// 路径规划
const isPathMode = ref(false)
const pathPoints = ref([])
const pathMarkers = ref([])
const pathLine = ref(null)

// 筛选功能
const showFilters = ref(false)
const filters = ref({
  minRating: 0,
  timeRange: 'all',
  distance: 0,
  centerLat: null,
  centerLng: null,
  userId: null
})

// 提示信息
const toast = ref({ show: false, message: '', type: 'success' })

// 计算属性
const totalFootprints = computed(() => footprints.value.length)

// 获取所有有足迹的唯一用户列表
const uniqueUsers = computed(() => {
  const userMap = new Map()
  footprints.value.forEach(fp => {
    if (!userMap.has(fp.userId)) {
      userMap.set(fp.userId, {
        id: fp.userId,
        username: fp.username,
        nickname: fp.nickname,
        avatar: fp.avatar
      })
    }
  })
  return Array.from(userMap.values())
})

// 活跃筛选条件数量
const activeFilterCount = computed(() => {
  let count = 0
  if (filters.value.minRating > 0) count++
  if (filters.value.timeRange !== 'all') count++
  if (filters.value.distance > 0) count++
  if (filters.value.userId) count++
  return count
})

const displayFootprints = computed(() => {
  if (viewMode.value === 'mine') {
    return filterFootprints(myFootprints.value)
  }
  return filterFootprints(footprints.value)
})

// 筛选足迹
const filterFootprints = (data) => {
  return data.filter(fp => {
    // 评分筛选
    if (filters.value.minRating > 0 && fp.rating < filters.value.minRating) {
      return false
    }
    
    // 时间筛选
    if (filters.value.timeRange !== 'all') {
      const fpDate = new Date(fp.date)
      const now = new Date()
      const diffTime = now - fpDate
      const diffDays = diffTime / (1000 * 60 * 60 * 24)
      
      if (filters.value.timeRange === 'week' && diffDays > 7) return false
      if (filters.value.timeRange === 'month' && diffDays > 30) return false
      if (filters.value.timeRange === 'quarter' && diffDays > 90) return false
      if (filters.value.timeRange === 'year' && diffDays > 365) return false
    }
    
    // 距离筛选
    if (filters.value.distance > 0 && filters.value.centerLat && fp.lat && fp.lng) {
      const distance = getDistance(
        filters.value.centerLat, filters.value.centerLng,
        fp.lat, fp.lng
      )
      if (distance > filters.value.distance) return false
    }
    
    // 用户筛选
    if (filters.value.userId && fp.userId !== filters.value.userId) {
      return false
    }
    
    return true
  })
}

// 计算两点之间的距离（公里）
const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371 // 地球半径（公里）
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  return R * c
}

// 获取用户名
const getUserName = (userId) => {
  const user = uniqueUsers.value.find(u => u.id === userId)
  return user?.nickname || user?.username || '未知用户'
}

// API
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

// 登录
const handleLogin = async () => {
  try {
    const res = await api.post('/login', loginForm.value)
    if (res.data.token) {
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data.user))
      currentUser.value = res.data.user
      authError.value = ''
      showAuthPanel.value = false  // 关闭登录面板
      loadMyFootprints()
    } else {
      authError.value = res.data.message || '登录失败'
    }
  } catch (e) {
    authError.value = e.response?.data?.message || '登录失败，请检查用户名和密码'
  }
}

// 注册
const handleRegister = async () => {
  try {
    const res = await api.post('/register', registerForm.value)
    if (res.data.token) {
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data.user))
      currentUser.value = res.data.user
      authError.value = ''
      loadMyFootprints()
    } else {
      authError.value = res.data.message || '注册失败'
    }
  } catch (e) {
    authError.value = e.response?.data?.message || '注册失败，用户名可能已存在'
  }
}

// 退出登录
const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  currentUser.value = null
  myFootprints.value = []
  footprints.value = []
  showUserMenu.value = false
  if (map.value) {
    markers.value.forEach(m => map.value.removeLayer(m))
    markers.value = []
  }
}

// 检查登录状态
const checkAuth = () => {
  const token = localStorage.getItem('token')
  const user = localStorage.getItem('user')
  if (token && user) {
    currentUser.value = JSON.parse(user)
    profileForm.value = { ...JSON.parse(user) }
  }
}

// 保存个人资料
const saveProfile = async () => {
  try {
    const token = localStorage.getItem('token')
    await api.put('/profile', {
      nickname: profileForm.value.nickname,
      bio: profileForm.value.bio,
      avatar: profileForm.value.avatar
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })
    
    // 更新本地存储
    currentUser.value = { ...currentUser.value, ...profileForm.value }
    localStorage.setItem('user', JSON.stringify(currentUser.value))
    
    showToast('保存成功！', 'success')
    showProfileModal.value = false
  } catch (e) {
    showToast('保存失败', 'error')
  }
}

// 地图相关
const mapSources = {
  gaode: {
    url: 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    subdomains: ['1', '2', '3', '4'],
    attribution: '&copy; 高德地图',
    isLocal: false
  },
  offline: {
    url: '/tiles/gaode/{z}/{x}/{y}.png',
    subdomains: [],
    attribution: '离线地图',
    isLocal: true,
    maxZoom: 15
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    subdomains: [],
    attribution: '&copy; Esri',
    isLocal: false
  },
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    subdomains: ['a', 'b', 'c'],
    attribution: '&copy; OpenStreetMap',
    isLocal: false
  }
}

// 初始化地图
const initMap = () => {
  const shenzhenCenter = [22.5431, 114.0579]
  map.value = L.map('map').setView(shenzhenCenter, 12)
  
  changeMapStyle()
  
  map.value.on('click', (e) => {
    if (viewMode.value === 'mine' || !currentUser.value) {
      if (isPathMode.value) {
        addPathPoint(e.latlng)
      } else {
        selectedLatLng.value = e.latlng
        reverseGeocode(e.latlng.lat, e.latlng.lng)
        showAddModal.value = true
      }
    } else {
      showToast('切换到"我的足迹"模式才能添加', 'error')
    }
  })
  
  setTimeout(() => {
    mapLoading.value = false
  }, 2000)
}

// 切换地图样式
const changeMapStyle = () => {
  if (tileLayer.value) {
    map.value.removeLayer(tileLayer.value)
  }
  
  const source = mapSources[mapStyle.value]
  tileLayer.value = L.tileLayer(source.url, {
    attribution: source.attribution,
    maxZoom: source.maxZoom || 18,
    minZoom: source.minZoom || 1,
    subdomains: source.subdomains,
    errorTileUrl: ''  // 加载失败时显示空白而不是错误图标
  }).addTo(map.value)
  
  // 监听瓦片加载错误
  tileLayer.value.on('tileerror', (e) => {
    console.warn('瓦片加载失败:', e.coords)
  })
}

// 地图工具
const zoomIn = () => map.value.zoomIn()
const zoomOut = () => map.value.zoomOut()
const resetView = () => map.value.setView([22.5431, 114.0579], 12)

// 反向地理编码
const reverseGeocode = async (lat, lng) => {
  try {
    const response = await fetch(`https://restapi.amap.com/v3/geocode/regeo?key=1ae6458a0c4766d8230c7d7db5291f5d&location=${lng},${lat}&extensions=base`)
    const data = await response.json()
    if (data.status === '1' && data.regeocode) {
      const address = data.regeocode.formatted_address
      selectedLocation.value = address.replace(/中华人民共和国|第.*?市|深圳/g, '').trim() || address
    }
  } catch (e) {
    selectedLocation.value = `${lat.toFixed(4)}, ${lng.toFixed(4)}`
  }
}

// 加载所有足迹
const loadFootprints = async () => {
  try {
    const res = await getFootprints()
    footprints.value = res.data.reverse()
    addMarkersToMap()
  } catch (e) {
    showToast('加载数据失败', 'error')
  }
}

// 加载我的足迹
const loadMyFootprints = async () => {
  if (!currentUser.value) return
  try {
    const token = localStorage.getItem('token')
    const res = await api.get('/footprints/my', {
      headers: { Authorization: `Bearer ${token}` }
    })
    myFootprints.value = res.data.reverse()
  } catch (e) {
    console.error('加载我的足迹失败', e)
  }
}

// 添加标记到地图
const addMarkersToMap = () => {
  if (!map.value) return
  
  markers.value.forEach(m => map.value.removeLayer(m))
  markers.value = []
  
  const dataToShow = viewMode.value === 'mine' ? myFootprints.value : footprints.value
  
  dataToShow.forEach(footprint => {
    if (footprint.type === 'path' && footprint.points) {
      const points = JSON.parse(footprint.points)
      if (points.length >= 2) {
        const latlngs = points.map(p => [p.lat, p.lng])
        const line = L.polyline(latlngs, {
          color: footprint.userId === currentUser?.value?.id ? '#10b981' : '#667eea',
          weight: 4,
          opacity: 0.8,
          dashArray: '10, 5'
        }).addTo(map.value)

        // 为路径线添加 popup
        const isOwner = footprint.userId === currentUser?.value?.id
        const popup = L.popup({
          closeButton: true,
          autoClose: false
        }).setContent(`
          <div class="custom-popup">
            <div class="popup-user" data-user-id="${footprint.userId}" style="cursor: ${!isOwner ? 'pointer' : 'default'}">
              <img src="${footprint.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'}" class="popup-avatar" />
              <span class="popup-username">${footprint.nickname || footprint.username}</span>
            </div>
            <h3>${footprint.name}</h3>
            <p class="popup-comment">🛤️ 包含 ${points.length} 个路径点</p>
            ${footprint.comment ? `<p class="popup-comment">${footprint.comment}</p>` : ''}
            <div class="popup-date">${formatDate(footprint.date)}</div>
          </div>
        `)

        line.bindPopup(popup)

        // 添加头像点击事件
        if (!isOwner) {
          popup.on('open', () => {
            const popupEl = popup.getElement()
            if (popupEl) {
              const userEl = popupEl.querySelector('.popup-user')
              if (userEl) {
                userEl.addEventListener('click', (e) => {
                  e.stopPropagation()
                  goToUserProfile(footprint.userId)
                })
              }
            }
          })
        }

        markers.value.push(line)
        
        points.forEach((point, index) => {
          const marker = L.marker([point.lat, point.lng], {
            icon: L.divIcon({
              className: 'custom-path-marker',
              html: `<div style="position:relative;width:28px;height:28px;color:white;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 2px 8px rgba(0,0,0,0.3);${footprint.userId === currentUser?.value?.id ? 'background:linear-gradient(135deg,#10b981,#059669)' : 'background:linear-gradient(135deg,#667eea,#764ba2)'}">${index + 1}</div>`,
              iconSize: [28, 28],
              iconAnchor: [14, 14]
            })
          }).addTo(map.value)

          // 为路径点添加 popup
          const isOwner = footprint.userId === currentUser?.value?.id
          const popup = L.popup({
            closeButton: true,
            autoClose: false
          }).setContent(`
            <div class="custom-popup">
              <div class="popup-user" data-user-id="${footprint.userId}" style="cursor: ${!isOwner ? 'pointer' : 'default'}">
                <img src="${footprint.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'}" class="popup-avatar" />
                <span class="popup-username">${footprint.nickname || footprint.username}</span>
              </div>
              <h3>${footprint.name}</h3>
              <p class="popup-comment">🛤️ 路径点 ${index + 1} / ${points.length}</p>
              ${footprint.comment ? `<p class="popup-comment">${footprint.comment}</p>` : ''}
              <div class="popup-date">${formatDate(footprint.date)}</div>
            </div>
          `)

          marker.bindPopup(popup)

          // 添加头像点击事件
          if (!isOwner) {
            popup.on('open', () => {
              const popupEl = popup.getElement()
              if (popupEl) {
                const userEl = popupEl.querySelector('.popup-user')
                if (userEl) {
                  userEl.addEventListener('click', (e) => {
                    e.stopPropagation()
                    goToUserProfile(footprint.userId)
                  })
                }
              }
            })
          }

          markers.value.push(marker)
        })
      }
    } else {
      const markerIcon = L.divIcon({
        className: 'custom-footprint-marker',
        html: `<div style="position:relative;width:40px;height:40px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.3);${footprint.userId === currentUser?.value?.id ? 'background:linear-gradient(135deg,#10b981,#059669)' : 'background:linear-gradient(135deg,#667eea,#764ba2)'}">
          <span style="transform:rotate(45deg);font-size:18px;">📍</span>
        </div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 40]
      })

      const marker = L.marker([footprint.lat, footprint.lng], { icon: markerIcon }).addTo(map.value)

      const isOwner = footprint.userId === currentUser?.value?.id
      const popup = L.popup({
        closeButton: true,
        autoClose: false
      }).setContent(`
        <div class="custom-popup">
          <div class="popup-user" data-user-id="${footprint.userId}" style="cursor: ${!isOwner ? 'pointer' : 'default'}">
            <img src="${footprint.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'}" class="popup-avatar" />
            <span class="popup-username">${footprint.nickname || footprint.username}</span>
          </div>
          <h3>${footprint.name}</h3>
          <div class="popup-rating">${'★'.repeat(footprint.rating)}${'☆'.repeat(5 - footprint.rating)}</div>
          ${footprint.comment ? `<p class="popup-comment">${footprint.comment}</p>` : ''}
          <div class="popup-date">${formatDate(footprint.date)}</div>
        </div>
      `)

      marker.bindPopup(popup)

      // 添加头像点击事件
      if (!isOwner) {
        popup.on('open', () => {
          const popupEl = popup.getElement()
          if (popupEl) {
            const userEl = popupEl.querySelector('.popup-user')
            if (userEl) {
              userEl.addEventListener('click', (e) => {
                e.stopPropagation()
                goToUserProfile(footprint.userId)
              })
            }
          }
        })
      }

      markers.value.push(marker)
    }
  })
}

// 聚焦足迹
const focusFootprint = (footprint) => {
  selectedId.value = footprint.id
  if (footprint.type === 'path') {
    const points = JSON.parse(footprint.points)
    if (points.length > 0) {
      const bounds = L.latLngBounds(points.map(p => [p.lat, p.lng]))
      map.value.fitBounds(bounds, { padding: [20, 20] })
    }
  } else {
    map.value.setView([footprint.lat, footprint.lng], 15)
  }
}

// 评分
const setRating = (rating) => {
  addForm.value.rating = rating
}

// 提交添加表单
const submitAddForm = async () => {
  if (addForm.value.rating === 0) {
    showToast('请选择评分', 'error')
    return
  }
  
  try {
    const token = localStorage.getItem('token')
    await createFootprint({
      name: addForm.value.name,
      lat: selectedLatLng.value.lat,
      lng: selectedLatLng.value.lng,
      rating: addForm.value.rating,
      comment: addForm.value.comment,
      location: selectedLocation.value,
      date: new Date().toISOString()
    }, token)
    showToast('添加成功！', 'success')
    closeAddModal()
    loadFootprints()
    loadMyFootprints()
  } catch (e) {
    showToast('添加失败', 'error')
  }
}

const closeAddModal = () => {
  showAddModal.value = false
  addForm.value = { name: '', rating: 0, comment: '' }
}

const openEditModal = (footprint) => {
  editForm.value = {
    id: footprint.id,
    name: footprint.name,
    rating: footprint.rating,
    comment: footprint.comment || ''
  }
  showEditModal.value = true
}

const closeEditModal = () => {
  showEditModal.value = false
  editForm.value = { id: null, name: '', rating: 0, comment: '' }
}

const submitEditForm = async () => {
  if (editForm.value.rating === 0) {
    showToast('请选择评分', 'error')
    return
  }
  
  try {
    const token = localStorage.getItem('token')
    await updateFootprint(editForm.value.id, {
      name: editForm.value.name,
      rating: editForm.value.rating,
      comment: editForm.value.comment
    }, token)
    showToast('修改成功！', 'success')
    closeEditModal()
    loadFootprints()
    loadMyFootprints()
  } catch (e) {
    showToast('修改失败', 'error')
  }
}

const confirmDelete = async (footprint) => {
  if (confirm(`确定要删除"${footprint.name}"吗？`)) {
    try {
      const token = localStorage.getItem('token')
      await deleteFootprint(footprint.id, token)
      showToast('删除成功！', 'success')
      loadFootprints()
      loadMyFootprints()
    } catch (e) {
      showToast('删除失败', 'error')
    }
  }
}

// 路径规划
const togglePathMode = () => {
  if (viewMode.value !== 'mine') {
    showToast('请先切换到"我的足迹"模式', 'error')
    return
  }
  isPathMode.value = !isPathMode.value
  if (!isPathMode.value) {
    clearPath()
  }
}

const addPathPoint = (latlng) => {
  pathPoints.value.push({ lat: latlng.lat, lng: latlng.lng })

  const marker = L.marker(latlng, {
    icon: L.divIcon({
      className: 'path-marker',
      html: `<div class="path-marker-inner mine">${pathPoints.value.length}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    })
  }).addTo(map.value)

  // 为临时路径点添加 popup
  if (currentUser.value) {
    const popup = L.popup({
      closeButton: true,
      autoClose: false
    }).setContent(`
      <div class="custom-popup">
        <div class="popup-user" style="cursor: pointer">
          <img src="${currentUser.value.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'}" class="popup-avatar" />
          <span class="popup-username">${currentUser.value.nickname || currentUser.value.username}</span>
        </div>
        <h3>路径点 ${pathPoints.value.length}</h3>
        <p class="popup-comment">📍 坐标：${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}</p>
        <p class="popup-comment">🛤️ 规划中的路径点</p>
      </div>
    `)

    marker.bindPopup(popup)

    // 添加头像点击事件
    popup.on('open', () => {
      const popupEl = popup.getElement()
      if (popupEl) {
        const userEl = popupEl.querySelector('.popup-user')
        if (userEl) {
          userEl.addEventListener('click', (e) => {
            e.stopPropagation()
            // 显示个人资料弹窗
            profileForm.value = { ...currentUser.value }
            showProfileModal.value = true
          })
        }
      }
    })
  }

  pathMarkers.value.push(marker)

  if (pathPoints.value.length >= 2) {
    if (pathLine.value) map.value.removeLayer(pathLine.value)
    const latlngs = pathPoints.value.map(p => [p.lat, p.lng])
    pathLine.value = L.polyline(latlngs, {
      color: '#10b981',
      weight: 4,
      opacity: 0.8,
      dashArray: '10, 5'
    }).addTo(map.value)
  }
}

const confirmPath = async () => {
  const name = prompt('请输入路径名称：', `我的路径 ${new Date().toLocaleDateString()}`)
  if (!name) return
  
  try {
    const token = localStorage.getItem('token')
    await createFootprint({
      name,
      type: 'path',
      points: JSON.stringify(pathPoints.value),
      rating: 0,
      comment: '自定义路径',
      date: new Date().toISOString()
    }, token)
    showToast('路径保存成功！', 'success')
    exitPathMode()
    loadFootprints()
    loadMyFootprints()
  } catch (e) {
    showToast('保存失败', 'error')
  }
}

const clearPath = () => {
  pathMarkers.value.forEach(m => map.value.removeLayer(m))
  pathMarkers.value = []
  if (pathLine.value) {
    map.value.removeLayer(pathLine.value)
    pathLine.value = null
  }
  pathPoints.value = []
}

const exitPathMode = () => {
  isPathMode.value = false
  clearPath()
}

// 筛选功能方法
const setMinRating = (rating) => {
  filters.value.minRating = filters.value.minRating === rating ? 0 : rating
  applyFilters()
}

const toggleDistanceFilter = () => {
  if (filters.value.distance === 0) {
    // 选择地图中心点作为筛选中心
    const center = map.value.getCenter()
    filters.value.centerLat = center.lat
    filters.value.centerLng = center.lng
    filters.value.distance = 10 // 默认10km
  } else {
    // 清除距离筛选
    filters.value.distance = 0
    filters.value.centerLat = null
    filters.value.centerLng = null
  }
  applyFilters()
}

const toggleUserFilter = (userId) => {
  filters.value.userId = filters.value.userId === userId ? null : userId
  applyFilters()
}

const applyFilters = () => {
  // 筛选会自动通过 computed 属性 displayFootprints 处理
  // 重新添加标记到地图
  nextTick(() => {
    if (map.value) {
      addMarkersToMap()
    }
  })
}

const clearAllFilters = () => {
  filters.value = {
    minRating: 0,
    timeRange: 'all',
    distance: 0,
    centerLat: null,
    centerLng: null,
    userId: null
  }
  applyFilters()
  showToast('已清除所有筛选条件', 'success')
}

// 查看他人主页
const goToUserProfile = async (userId) => {
  try {
    const res = await api.get(`/users/id/${userId}`)
    userProfile.value = res.data
    
    const footprintsRes = await api.get(`/footprints/user/${userId}`)
    userFootprints.value = footprintsRes.data
    
    showUserProfileModal.value = true
  } catch (e) {
    showToast('加载用户信息失败', 'error')
  }
}

// 工具函数
const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const showToast = (message, type = 'success') => {
  toast.value = { show: true, message, type }
  setTimeout(() => {
    toast.value.show = false
  }, 3000)
}

// 监听视图模式变化
watch(viewMode, () => {
  if (map.value) {
    addMarkersToMap()
  }
})

// 暴露给全局，供 popup 调用
if (typeof window !== 'undefined') {
  window.openUserProfile = goToUserProfile
}

// 生命周期
onMounted(async () => {
  await nextTick()
  checkAuth()
  initMap()
  if (currentUser.value) {
    loadFootprints()
    loadMyFootprints()
  } else {
    // 未登录也加载所有足迹用于浏览
    loadFootprints()
  }
})
</script>

<style>
/* CSS 变量 */
:root {
  --primary: #667eea;
  --primary-dark: #764ba2;
  --success: #10b981;
  --danger: #ef4444;
  --warning: #f59e0b;
  --text: #1f2937;
  --text-light: #6b7280;
  --bg: #f8fafc;
  --card-bg: #ffffff;
  --shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  --shadow-hover: 0 8px 30px rgba(0, 0, 0, 0.15);
  --radius: 16px;
  --radius-sm: 8px;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
  background: var(--bg);
  color: var(--text);
  overflow: hidden;
}

.app-container {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
}

/* 背景动画 */
.bg-animation {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}

.bg-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.4;
  animation: float 20s infinite ease-in-out;
}

.bg-orb-1 {
  width: 600px;
  height: 600px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  top: -200px;
  left: -200px;
}

.bg-orb-2 {
  width: 500px;
  height: 500px;
  background: linear-gradient(135deg, #f093fb, #f5576c);
  bottom: -150px;
  right: -150px;
  animation-delay: -7s;
}

.bg-orb-3 {
  width: 400px;
  height: 400px;
  background: linear-gradient(135deg, #4facfe, #00f2fe);
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  animation-delay: -14s;
}

@keyframes float {
  0%, 100% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(30px, -30px) scale(1.05); }
  66% { transform: translate(-20px, 20px) scale(0.95); }
}

/* 登录/注册页面 */
.auth-container {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  z-index: 10;
}

.auth-modal {
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(20px);
  border-radius: 24px;
  padding: 40px;
  width: 90%;
  max-width: 420px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
  position: relative;
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.auth-close {
  position: absolute;
  top: 16px;
  right: 16px;
  font-size: 28px;
  color: #999;
  background: none;
  border: none;
  cursor: pointer;
  width: 32px;
  height: 32px;
  line-height: 1;
}

.auth-close:hover {
  color: #333;
}

.auth-header-center {
  text-align: center;
  margin-bottom: 32px;
}

.auth-header-center .logo-icon {
  font-size: 48px;
  display: block;
  margin-bottom: 12px;
  animation: bounce 2s infinite;
}

.auth-header-center h2 {
  font-size: 24px;
  color: #1f2937;
  margin-bottom: 8px;
}

.auth-header-center p {
  color: #6b7280;
  font-size: 14px;
}

.auth-card {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  border-radius: 24px;
  padding: 40px;
  width: 90%;
  max-width: 420px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

.auth-header {
  text-align: center;
  margin-bottom: 32px;
}

.auth-header .logo-icon {
  font-size: 48px;
  display: block;
  margin-bottom: 12px;
  animation: bounce 2s infinite;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

.auth-header h1 {
  font-size: 28px;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 8px;
}

.auth-header p {
  color: var(--text-light);
  font-size: 14px;
}

.auth-form h2 {
  font-size: 20px;
  margin-bottom: 24px;
  color: var(--text);
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: var(--text);
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 14px 16px;
  border: 2px solid #e5e7eb;
  border-radius: var(--radius-sm);
  font-size: 14px;
  transition: all 0.2s;
  font-family: inherit;
}

.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--primary);
}

.btn {
  padding: 12px 20px;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn-block {
  width: 100%;
}

.btn-primary {
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: #e5e7eb;
  color: var(--text);
}

.btn-danger {
  background: var(--danger);
  color: white;
}

.btn-path {
  background: linear-gradient(135deg, var(--success), #059669);
  color: white;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

.auth-switch {
  text-align: center;
  margin-top: 20px;
  color: var(--text-light);
}

.auth-switch a {
  color: var(--primary);
  cursor: pointer;
  text-decoration: none;
}

.auth-switch a:hover {
  text-decoration: underline;
}

.auth-error {
  color: var(--danger);
  text-align: center;
  margin-top: 16px;
  padding: 12px;
  background: #fee2e2;
  border-radius: var(--radius-sm);
}

/* 主应用 */
.main-app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  position: relative;
  z-index: 1;
}

.app-header {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
  padding: 12px 24px;
  z-index: 100;
}

.header-content {
  max-width: 1800px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  font-size: 28px;
}

.logo-text h1 {
  font-size: 20px;
  font-weight: 700;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.logo-text p {
  font-size: 12px;
  color: var(--text-light);
}

.header-center {
  display: flex;
  gap: 16px;
}

.view-toggle {
  display: flex;
  background: #f3f4f6;
  border-radius: 30px;
  padding: 4px;
}

.view-toggle button {
  padding: 8px 20px;
  border: none;
  background: transparent;
  border-radius: 26px;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-light);
  transition: all 0.2s;
}

.view-toggle button.active {
  background: white;
  color: var(--primary);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.header-right {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
}

.path-mode-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, var(--success), #059669);
  padding: 6px 12px;
  border-radius: 20px;
  color: white;
}

.path-info {
  font-size: 13px;
  font-weight: 500;
}

.map-style-selector {
  display: flex;
  align-items: center;
}

.style-select-inline {
  padding: 8px 16px;
  border: 1px solid #e5e7eb;
  border-radius: var(--radius-sm);
  font-size: 13px;
  cursor: pointer;
  outline: none;
  background: white;
  color: var(--text);
  transition: all 0.2s;
}

.style-select-inline:hover {
  border-color: var(--primary);
}

.style-select-inline:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.1);
}

/* 路径规划提示 */
.path-hint {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(255, 255, 255, 0.95);
  padding: 12px 24px;
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  font-size: 14px;
  color: var(--text);
  pointer-events: none;
  z-index: 100;
}

.user-menu {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 30px;
  background: #f3f4f6;
  transition: all 0.2s;
}

.user-menu:hover {
  background: #e5e7eb;
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}

.user-name {
  font-weight: 500;
  color: var(--text);
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 8px;
  background: white;
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  min-width: 180px;
  overflow: hidden;
}

.dropdown-menu a {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  color: var(--text);
  text-decoration: none;
  cursor: pointer;
  transition: background 0.2s;
}

.dropdown-menu a:hover {
  background: #f3f4f6;
}

/* 主内容区 */
.app-main {
  flex: 1;
  display: flex;
  gap: 0;
  overflow: hidden;
}

.map-container {
  flex: 1;
  position: relative;
}

.map {
  width: 100%;
  height: 100%;
}

.map-loading {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(255, 255, 255, 0.95);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  z-index: 10;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #e5e7eb;
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 地图工具栏 */
.map-toolbar {
  position: absolute;
  top: 16px;
  right: 16px;
  background: white;
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  z-index: 100;
}

.tool-btn {
  width: 40px;
  height: 40px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 16px;
  color: var(--text);
  transition: all 0.2s;
}

.tool-btn:hover {
  background: var(--primary);
  color: white;
}

.tool-divider {
  height: 1px;
  background: #e5e7eb;
  margin: 4px 0;
}

/* 筛选工具栏 */
.filter-toolbar {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  background: white;
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  z-index: 100;
  min-width: 320px;
  max-width: 90%;
}

.filter-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  cursor: pointer;
  border-bottom: 1px solid #f3f4f6;
}

.filter-title {
  font-weight: 600;
  color: var(--text);
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-badge {
  background: var(--primary);
  color: white;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: normal;
}

.filter-content {
  padding: 16px;
  max-height: 400px;
  overflow-y: auto;
}

.filter-group {
  margin-bottom: 16px;
}

.filter-group:last-child {
  margin-bottom: 0;
}

.filter-group label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--text);
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.center-hint {
  font-size: 11px;
  color: var(--success);
  font-weight: normal;
}

.star-filter {
  display: flex;
  align-items: center;
  gap: 4px;
}

.star-filter .star-btn {
  font-size: 20px;
  color: #e5e7eb;
  cursor: pointer;
  transition: all 0.2s;
}

.star-filter .star-btn.active {
  color: #fbbf24;
}

.star-filter .star-btn.readonly:hover {
  color: #fbbfbf;
}

.star-filter .clear-filter {
  margin-left: 8px;
  font-size: 12px;
  color: var(--text-light);
  background: none;
  border: none;
  cursor: pointer;
}

.star-filter .clear-filter:hover {
  color: var(--danger);
}

.filter-select {
  width: 100%;
  padding: 10px 12px;
  border: 2px solid #e5e7eb;
  border-radius: var(--radius-sm);
  font-size: 14px;
  cursor: pointer;
  outline: none;
  transition: all 0.2s;
}

.filter-select:focus {
  border-color: var(--primary);
}

.distance-filter {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.distance-btn {
  padding: 10px 16px;
  border: 2px solid #e5e7eb;
  border-radius: var(--radius-sm);
  background: white;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.distance-btn:hover {
  border-color: var(--primary);
}

.distance-btn.active {
  border-color: var(--success);
  background: #ecfdf5;
  color: var(--success);
}

.distance-slider {
  display: flex;
  align-items: center;
  gap: 12px;
}

.distance-slider input[type="range"] {
  flex: 1;
  height: 4px;
  -webkit-appearance: none;
  background: #e5e7eb;
  border-radius: 2px;
  outline: none;
}

.distance-slider input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  background: var(--success);
  border-radius: 50%;
  cursor: pointer;
}

.distance-slider span {
  font-size: 13px;
  color: var(--text-light);
  min-width: 40px;
}

.user-filter .user-avatars {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.user-avatar-filter {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  cursor: pointer;
  border: 3px solid transparent;
  transition: all 0.2s;
  object-fit: cover;
}

.user-avatar-filter:hover {
  transform: scale(1.1);
}

.user-avatar-filter.active {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.3);
}

.selected-user {
  display: block;
  margin-top: 8px;
  font-size: 12px;
  color: var(--primary);
}

.filter-actions {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #f3f4f6;
}

/* 路径工具栏 */
.path-toolbar {
  position: absolute;
  top: 16px;
  left: 16px;
  background: white;
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: 16px;
  z-index: 100;
  min-width: 280px;
}

.path-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.path-title {
  font-weight: 600;
  color: var(--success);
}

.path-count {
  background: var(--success);
  color: white;
  padding: 2px 10px;
  border-radius: 20px;
  font-size: 12px;
}

.path-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.path-preview {
  max-height: 200px;
  overflow-y: auto;
}

.path-point {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid #f3f4f6;
}

.point-num {
  width: 24px;
  height: 24px;
  background: var(--success);
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
}

.point-coord {
  font-size: 12px;
  color: var(--text-light);
  font-family: monospace;
}

.normal-toolbar {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 100;
}

/* 侧边栏 */
.sidebar {
  width: 380px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20px);
  border-left: 1px solid rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sidebar-header {
  padding: 16px 20px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.sidebar-header h2 {
  font-size: 16px;
  color: var(--text);
}

.stats-mini {
  font-size: 13px;
  color: var(--text-light);
  background: #f3f4f6;
  padding: 4px 12px;
  border-radius: 20px;
}

.footprints-list {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: var(--text-light);
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.empty-hint {
  font-size: 13px;
  margin-top: 8px;
}

/* 足迹卡片 */
.footprint-card {
  background: white;
  border-radius: var(--radius);
  padding: 14px;
  margin-bottom: 12px;
  box-shadow: var(--shadow);
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
}

.footprint-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-hover);
}

.footprint-card.active {
  border-color: var(--primary);
}

.card-user {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  cursor: pointer;
}

.card-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
}

.card-username {
  font-size: 13px;
  color: var(--primary);
  font-weight: 500;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 6px;
}

.card-title {
  font-weight: 600;
  color: var(--text);
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.card-title i {
  color: var(--primary);
}

.card-date {
  font-size: 11px;
  color: var(--text-light);
}

.card-rating {
  margin-bottom: 6px;
}

.star {
  color: #e5e7eb;
  font-size: 12px;
}

.star.filled {
  color: #fbbf24;
}

.card-comment {
  font-size: 13px;
  color: var(--text-light);
  line-height: 1.4;
  margin-bottom: 6px;
}

.card-location {
  font-size: 12px;
  color: var(--primary);
  margin-bottom: 10px;
}

.card-actions {
  display: flex;
  gap: 8px;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.modal-content {
  background: white;
  border-radius: var(--radius);
  width: 90%;
  max-width: 480px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  animation: modalIn 0.3s ease;
}

@keyframes modalIn {
  from {
    opacity: 0;
    transform: scale(0.9) translateY(20px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid #e5e7eb;
}

.modal-header h2 {
  font-size: 18px;
  color: var(--text);
}

.close-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: #f3f4f6;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s;
}

.close-btn:hover {
  background: var(--danger);
  color: white;
}

.modal-form {
  padding: 24px;
}

.location-display {
  background: #f0f9ff;
  border: 2px solid #bae6fd;
  border-radius: var(--radius-sm);
  padding: 12px 16px;
  color: #0369a1;
  font-size: 14px;
}

.star-rating {
  display: flex;
  gap: 4px;
}

.star-btn {
  font-size: 28px;
  color: #e5e7eb;
  cursor: pointer;
  transition: all 0.2s;
}

.star-btn:hover,
.star-btn.active {
  color: #fbbf24;
  transform: scale(1.1);
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
}

/* 个人资料弹窗 */
.profile-modal {
  max-width: 420px;
}

.profile-avatar-section {
  text-align: center;
  margin-bottom: 20px;
}

.profile-avatar-large {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 12px;
  border: 4px solid var(--primary);
}

.avatar-input {
  width: 100%;
  text-align: center;
}

/* 他人主页弹窗 */
.user-profile-modal {
  max-width: 500px;
}

.user-profile-content {
  padding: 24px;
}

.user-profile-header {
  display: flex;
  gap: 20px;
  margin-bottom: 24px;
}

.user-profile-header .profile-avatar-large {
  width: 80px;
  height: 80px;
  margin-bottom: 0;
}

.user-profile-info {
  flex: 1;
}

.user-profile-info h3 {
  font-size: 20px;
  margin-bottom: 8px;
}

.user-bio {
  color: var(--text-light);
  font-size: 14px;
  margin-bottom: 12px;
}

.user-stats {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: var(--text-light);
}

.user-profile-footprints h4 {
  font-size: 14px;
  margin-bottom: 12px;
  color: var(--text);
}

.footprints-list-modal {
  max-height: 300px;
  overflow-y: auto;
}

.footprint-card-mini {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  background: #f8fafc;
  border-radius: var(--radius-sm);
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.footprint-card-mini:hover {
  background: #f3f4f6;
}

.footprint-card-mini .card-title {
  font-size: 13px;
}

.card-rating-mini .star {
  font-size: 10px;
}

.no-data {
  text-align: center;
  color: var(--text-light);
  padding: 20px;
}

/* 提示信息 */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  padding: 14px 28px;
  border-radius: var(--radius);
  color: white;
  font-weight: 500;
  z-index: 2000;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
}

.toast.success {
  background: linear-gradient(135deg, var(--success), #059669);
}

.toast.error {
  background: linear-gradient(135deg, var(--danger), #dc2626);
}

.fade-enter-active,
.fade-leave-active {
  transition: all 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(20px);
}

/* 地图标记 */
.path-marker, .footprint-marker {
  position: relative;
}

.path-marker-inner {
  position: relative;
  width: 28px;
  height: 28px;
  color: white;
  border-radius: 50%;
  border: 3px solid white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.path-marker-inner.mine {
  background: linear-gradient(135deg, #10b981, #059669);
}

.path-marker-inner.other {
  background: linear-gradient(135deg, #667eea, #764ba2);
}

.marker-pin {
  position: relative;
  width: 40px;
  height: 40px;
  border-radius: 50% 50% 50% 0;
  transform: rotate(-45deg);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.marker-pin span {
  transform: rotate(45deg);
  font-size: 18px;
}

/* 弹出框样式 */
.custom-popup {
  font-family: 'Segoe UI', sans-serif;
  padding: 8px;
  min-width: 180px;
}

.popup-user {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid #f3f4f6;
}

.popup-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
}

.popup-username {
  font-weight: 500;
  color: var(--primary);
}

.custom-popup h3 {
  color: var(--text);
  margin-bottom: 8px;
  font-size: 15px;
}

.popup-rating {
  color: #fbbf24;
  font-size: 13px;
  margin-bottom: 8px;
}

.popup-comment {
  color: var(--text-light);
  font-size: 13px;
  line-height: 1.4;
  margin-bottom: 8px;
}

.popup-date {
  color: #9ca3af;
  font-size: 11px;
}

/* 滚动条 */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}
</style>
