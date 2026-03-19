import axios from 'axios'

const createApi = (token) => {
  const config = {
    baseURL: '/api',
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json'
    }
  }
  
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  
  return axios.create(config)
}

// 获取所有足迹（公开）
export const getFootprints = (token) => createApi(token).get('/footprints')

// 获取我的足迹
export const getMyFootprints = (token) => createApi(token).get('/footprints/my')

// 获取用户足迹
export const getUserFootprints = (userId, token) => createApi(token).get(`/footprints/user/${userId}`)

// 获取单个足迹
export const getFootprint = (id, token) => createApi(token).get(`/footprints/${id}`)

// 创建足迹
export const createFootprint = (data, token) => createApi(token).post('/footprints', data)

// 更新足迹
export const updateFootprint = (id, data, token) => createApi(token).put(`/footprints/${id}`, data)

// 删除足迹
export const deleteFootprint = (id, token) => createApi(token).delete(`/footprints/${id}`)

// 用户登录
export const login = (data) => createApi().post('/login', data)

// 用户注册
export const register = (data) => createApi().post('/register', data)

// 获取用户信息
export const getUserInfo = (token) => createApi(token).get('/userinfo')

// 获取其他用户信息
export const getUserByUsername = (username, token) => createApi(token).get(`/users/${username}`)

// 更新个人资料
export const updateProfile = (data, token) => createApi(token).put('/profile', data)

export default { getFootprints, getMyFootprints, getUserFootprints, getFootprint, createFootprint, updateFootprint, deleteFootprint, login, register, getUserInfo, getUserByUsername, updateProfile }
