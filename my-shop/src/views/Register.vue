<template>
  <div class="register-container">
    <div class="card">
      <h2>注册账户</h2>
      <form @submit.prevent="onRegister">
        <div class="form-group">
          <label>邮箱</label>
          <input v-model="email" type="email" name="email" autocomplete="email" required />
          <button type="button" class="btn-small" @click="getCode" :disabled="sending">获取验证码</button>
        </div>

        <div v-if="showCodeInput" class="form-group">
          <label>验证码</label>
          <input v-model="code" type="text" required />
        </div>

        <div class="form-group">
          <label>用户名</label>
          <input v-model="username" type="text" required />
        </div>

        <div class="form-group">
          <label>密码</label>
          <input v-model="password" type="password" autocomplete="new-password" required />
        </div>

        <div class="form-group">
          <label>确认密码</label>
          <input v-model="confirm" type="password" required />
        </div>

        <div class="form-actions">
          <button type="submit" class="btn">注册</button>
        </div>
      </form>

      <div v-if="error" class="alert">{{ error }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import api from '../services/api'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const email = ref('')
const code = ref('')
const username = ref('')
const password = ref('')
const confirm = ref('')
const sending = ref(false)
const showCodeInput = ref(false)
const error = ref('')

const router = useRouter()
const auth = useAuthStore()

async function getCode() {
  if (!email.value) { error.value = '请输入邮箱'; return }
  sending.value = true
  const res = await api.sendVerificationCode(email.value)
  sending.value = false
  if (res.success) {
    showCodeInput.value = true
    error.value = ''
    alert('验证码已发送（mock），请查看控制台')
  } else {
    error.value = '验证码发送失败'
  }
}

async function onRegister() {
  error.value = ''
  if (password.value !== confirm.value) { error.value = '两次密码不一致'; return }
  if (!code.value) { error.value = '请输入验证码'; return }
  const res = await api.register({ email: email.value, username: username.value, password: password.value, code: code.value })
  if (!res.success) { error.value = '注册失败，验证码错误或其他'; return }
  // 注册成功，直接设置 auth 并跳转
  auth.token = res.token
  auth.role = 'user'
  auth.username = res.username
  localStorage.setItem('token', res.token)
  localStorage.setItem('role', 'user')
  localStorage.setItem('username', res.username)
  router.push('/user')
}
</script>

<style scoped>
.register-container { display:flex; justify-content:center; align-items:center; min-height:60vh }
.card { background:white; padding:1.5rem; border-radius:8px; width:380px }
.form-group { margin-bottom:0.75rem }
.btn-small { margin-top:0.5rem }
.form-actions { margin-top:1rem }
.alert { color:#b00020 }
</style>
