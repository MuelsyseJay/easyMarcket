<template>
  <div class="supplier-history">
    <div class="history-head"><h3>历史已发货订单</h3></div>
    <div v-if="loading" class="empty">加载中...</div>
    <div v-else-if="orders.length===0" class="empty">暂无历史订单</div>
    <div v-else class="orders-list">
      <div v-for="o in orders" :key="o.id" class="order-item">
        <div class="order-meta">
          <strong>订单 #{{ o.id }}</strong>
          <div class="muted">买家：{{ o.user }} • 商品数：{{ o.items.length }}</div>
        </div>
        <div class="order-status">{{ o.status }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import api from '../../services/api'

const route = useRoute()
const supplierId = route.params.supplierId
const orders = ref([])
const loading = ref(true)

onMounted(async () => {
  const all = await api.fetchEnterpriseOrders()
  orders.value = (all || []).filter(o => o.supplierId == supplierId && o.status === '已发货')
  loading.value = false
})
</script>

<style scoped>
.order-item { display:flex; justify-content:space-between; align-items:center; padding:0.8rem; background:white; border-radius:8px; margin-bottom:0.6rem }
.order-item { display:flex; justify-content:space-between; align-items:center; padding:0.9rem; background:white; border-radius:8px; margin-bottom:0.6rem; box-shadow:0 6px 18px rgba(2,6,23,0.04) }
.muted { color:#64748b; font-size:0.9rem }
.empty { color:#64748b; padding:1rem; background:#f8fafc; border-radius:8px; text-align:center }
.history-head { margin-bottom:0.75rem }
.order-status { color:#065f46; font-weight:600 }
</style>
