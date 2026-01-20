import { defineStore } from 'pinia'
import api from '../services/api'
import router from '../router'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    // Prefer sessionStorage (temporary supplier sessions) over localStorage persistent login
    token: sessionStorage.getItem('token') || localStorage.getItem('token') || '',
    role: sessionStorage.getItem('role') || localStorage.getItem('role') || '', // 'user' or 'enterprise' or 'supplier'
    username: sessionStorage.getItem('username') || localStorage.getItem('username') || ''
  }),
  getters: {
    isLoggedIn: (state) => !!state.token
  },
  actions: {
    async login({ email, password, role }) {
      // 这里调用 mock API（或真实后端）
      const res = await api.login({ email, password, role })
      if (res.success) {
        this.token = res.token
        // 优先使用后端返回的角色/用户名
        this.role = res.role || role
        this.username = res.username || email
        // persistent login stored in localStorage
        localStorage.setItem('token', res.token)
        localStorage.setItem('role', this.role)
        localStorage.setItem('username', this.username)
      }
      return res
    },
    logout() {
      this.token = ''
      this.role = ''
      this.username = ''
      // clear both persistent and session storage
      localStorage.removeItem('token')
      localStorage.removeItem('role')
      localStorage.removeItem('username')
      sessionStorage.removeItem('token')
      sessionStorage.removeItem('role')
      sessionStorage.removeItem('username')
      router.push('/login')
    }
  }
})