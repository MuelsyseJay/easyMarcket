<template>
  <section class="user-dashboard">
    <div class="dashboard-header">
      <h1>用户中心</h1>
      <p class="subtitle">欢迎回来，{{ auth.username }}！</p>
    </div>

    <div class="quick-stats">
      <div class="stat-card">
        <div class="stat-icon">🛒</div>
        <div class="stat-content">
          <div class="stat-value">{{ cartCount }}</div>
          <div class="stat-label">购物车商品</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">📦</div>
        <div class="stat-content">
          <div class="stat-value">{{ orderCount }}</div>
          <div class="stat-label">历史订单</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">💰</div>
        <div class="stat-content">
          <div class="stat-value">¥{{ totalSpent }}</div>
          <div class="stat-label">总消费</div>
        </div>
      </div>
    </div>

    <router-view />
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '../../stores/auth'
import api from '../../services/api'
import { useCartStore } from '../../stores/cart'

const auth = useAuthStore()
const cartStore = useCartStore()
const cartCount = computed(() => cartStore.totalItems())
const orderCount = ref(0)
const totalSpent = ref('0.00')

async function loadStats() {
  // ensure cart store is initialized and loaded
  try {
    cartStore.init()
  } catch (e) {}

  // fetch orders and compute stats
  try {
    const orders = await api.fetchUserOrders(auth.username)
    orderCount.value = (orders || []).length
    // compute total spent from orders items if available
    const sum = (orders || []).reduce((s, o) => {
      const items = o.items || []
      return s + items.reduce((ss, it) => ss + ((it.price || 0) * (it.qty || it.Count || 0)), 0)
    }, 0)
    totalSpent.value = (+sum).toFixed(2)
  } catch (e) {
    totalSpent.value = '0.00'
  }
}

onMounted(loadStats)
</script>

<style scoped>
.user-dashboard {
  width: 100%;
}

.dashboard-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 2rem;
  border-radius: 12px;
  margin-bottom: 2rem;
}

.dashboard-header h1 {
  margin: 0 0 0.5rem 0;
  font-size: 2rem;
  color: white;
}

.subtitle {
  margin: 0;
  font-size: 1.1rem;
  opacity: 0.9;
}

.quick-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
}

.stat-icon {
  font-size: 2.5rem;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: #2c3e50;
  line-height: 1;
}

.stat-label {
  font-size: 0.9rem;
  color: #6c757d;
  margin-top: 0.5rem;
}

@media (max-width: 768px) {
  .dashboard-header {
    padding: 1.5rem;
  }

  .quick-stats {
    grid-template-columns: 1fr;
  }
}
</style>