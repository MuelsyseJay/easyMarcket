<template>
  <div class="middle-sales">
    <h3>销售统计</h3>
    <div v-if="loading" class="empty">加载中...</div>
    <div v-else class="stats-grid">
      <div class="stat-card">
        <div class="label">总销售额</div>
        <div class="value">{{ formatCurrency(stats.totalSales) }}</div>
      </div>
      <div class="stat-card">
        <div class="label">已发货订单数</div>
        <div class="value">{{ stats.orderCount }}</div>
      </div>
      <div class="stat-card">
        <div class="label">平均订单价值</div>
        <div class="value">{{ formatCurrency(stats.avgOrder) }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '../../services/api'

const stats = ref({ totalSales: 0, orderCount: 0, avgOrder: 0 })
const loading = ref(true)

onMounted(async () => {
  const res = await api.fetchMiddlemanSalesStats()
  stats.value = res || stats.value
  loading.value = false
})

function formatCurrency(v) {
  return '¥' + (v || 0).toFixed(2)
}
</script>

<style scoped>
.stat { margin: 0.6rem 0; background: white; padding: 0.8rem; border-radius: 8px }
.stats-grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:1rem }
.stat-card { background:white; padding:1rem; border-radius:10px; box-shadow:0 8px 24px rgba(2,6,23,0.04) }
.label { color:#64748b; font-size:0.9rem }
.value { font-size:1.2rem; font-weight:700; margin-top:0.5rem }
.empty { color:#64748b; padding:1rem; background:#f8fafc; border-radius:8px; text-align:center }
</style>
