<template>
  <div class="my-orders">
    <div class="section-header">
      <h2>我的订单</h2>
    </div>

    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="orders.length===0" class="empty-state">暂无订单</div>

    <div v-else class="orders-grid">
      <div v-for="o in orders" :key="o.id" class="order-card">
        <div class="order-header">
          <div class="order-id">订单号：#{{ o.id }}</div>
          <span :class="getStatusBadgeClass(o.status)" class="badge">{{ o.status === '拒绝' ? '已取消' : o.status }}</span>
        </div>
        <div class="order-body">
          <div class="order-info-row">
            <span class="info-label">👤 买家：</span>
            <span class="info-value">{{ o.user || auth.username }}</span>
          </div>

          <div class="order-items">
            <p class="items-label">📦 商品：</p>
            <ul class="items-list">
              <li v-for="item in o.items" :key="item.productId" class="item">
                {{ item.name || ('商品 #' + item.productId) }} × {{ item.qty }}
              </li>
            </ul>
          </div>

          <div class="order-timeline">
            <div class="timeline-item">
              <div class="timeline-dot" :class="o.status !== '待处理' ? 'done' : ''"></div>
              <div class="timeline-label">
                <span>订单创建</span>
                <small>{{ formatDate(o.time || o.Time) }}</small>
              </div>
            </div>
            <div class="timeline-item">
              <div class="timeline-dot" :class="['已接受', '已发货'].includes(o.status) ? 'done' : ''"></div>
              <div class="timeline-label">
                <span>已接受</span>
              </div>
            </div>
            <div class="timeline-item">
              <div class="timeline-dot" :class="o.status === '已发货' ? 'done' : ''"></div>
              <div class="timeline-label">
                <span>已发货</span>
              </div>
            </div>
          </div>
        </div>
        <div class="order-footer">
          <button v-if="o.status !== '已发货' && o.status !== '已接受' && o.status !== '拒绝'" @click="cancel(o)" class="btn btn-sm btn-danger">取消订单</button>
          <button class="btn btn-sm" @click="viewDetails(o)">查看详情</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '../../services/api'
import { useAuthStore } from '../../stores/auth'

const auth = useAuthStore()
const orders = ref([])
const loading = ref(true)

onMounted(async () => {
  const all = await api.fetchUserOrders(auth.username)
  // show orders that are not yet shipped (新订单及处理中) and exclude cancelled
  orders.value = (all || []).filter(o => (o.status !== '已发货' && o.status !== '拒绝'))
  loading.value = false
})

async function cancel(order) {
  if (order.status === '已发货' || order.status === '已接受') { alert('已接受或已发货订单无法取消'); return }
  if (!confirm('确定要取消此订单吗？')) return
  const res = await api.cancelOrder(order.id)
  if (res && res.success) {
    const idx = orders.value.findIndex(x => x.id === order.id)
    if (idx >= 0) orders.value.splice(idx, 1)
  } else {
    alert('取消订单失败，请稍后重试')
  }
}

function viewDetails(o) {
  alert(`订单 #${o.id}\n状态：${o.status}\n商品数：${o.items.length}`)
}

function getStatusBadgeClass(status) {
  const statusMap = {
    '待处理': 'badge-warning',
    '已接受': 'badge-primary',
    '已发货': 'badge-success',
    '拒绝': 'badge-danger'
  }
  return statusMap[status] || 'badge-secondary'
}

function formatDate(date) {
  if (!date) return ''
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}
</script>

<style scoped>
.orders-grid {
  display: grid;
  gap: 1.5rem;
}

.order-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.06);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
.order-card:hover { transform: translateY(-4px); box-shadow: 0 12px 30px rgba(0,0,0,0.12); }

.order-header {
  background: linear-gradient(135deg, #f8f9fa 0%, #eef2f6 100%);
  padding: 1rem 1.25rem;
  display:flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #eef2f6;
}
.order-id { font-weight: 700; color: #2c3e50 }

.badge {
  padding: 0.45rem 0.9rem;
  border-radius: 18px;
  font-weight: 700;
  font-size: 0.9rem;
}
.badge-warning { background:#fff3cd; color:#856404 }
.badge-primary { background:#cfe2ff; color:#084298 }
.badge-success { background:#d1e7dd; color:#0f5132 }
.badge-danger { background:#f8d7da; color:#842029 }
.badge-secondary { background:#e9ecef; color:#495057 }

.order-body { padding: 1rem 1.25rem }
.order-info-row { display:flex; gap:0.75rem; margin-bottom:0.75rem }
.info-label { font-weight:600; color:#495057 }
.info-value { color:#2c3e50 }

.order-items { margin: 0.8rem 0 }
.items-label { font-weight:600; margin:0 0 0.5rem 0 }
.items-list { list-style: none; padding-left: 1rem; margin:0 }
.item { padding: 0.35rem 0; color:#6c757d; position: relative; padding-left: 1.25rem }
.item::before { content: '▪'; position: absolute; left: 0; color: #5b8def }

.order-timeline {
  margin-top: 1rem;
  padding: 0.8rem;
  background: #f8f9fb;
  border-radius: 8px;
  display:flex;
  justify-content: space-around;
  position: relative;
}
.order-timeline::before { content: ''; position: absolute; top: 50%; left: 1rem; right: 1rem; height: 2px; background:#e9edf3; transform: translateY(-50%); z-index:1 }
.timeline-item { display:flex; flex-direction:column; align-items:center; z-index:2; flex:1 }
.timeline-dot { width:18px; height:18px; border-radius:50%; background:white; border:3px solid #e9edf3; margin-bottom:0.4rem; transition:all 0.18s }
.timeline-dot.done { background: #28a745; border-color:#28a745 }
.timeline-label { text-align:center }
.timeline-label span { font-weight:600; color:#2c3e50; display:block }
.timeline-label small { color:#6c757d; display:block; margin-top:0.25rem }

.order-footer { padding: 0.9rem 1.25rem; border-top: 1px solid #eef2f6; display:flex; gap:0.75rem; justify-content:flex-end }
.order-footer .btn { padding:0.5rem 1rem; border-radius:8px }
.btn-sm { font-size:0.92rem }
.btn-danger { background: #ff6b6b; color:white; border:none }
.btn-outline { background:transparent; border:1px solid #2b6cb0; color:#2b6cb0 }

@media (max-width: 768px) {
  .order-header { flex-direction: column; align-items:flex-start; gap:0.5rem }
  .order-timeline { flex-direction: column }
  .order-timeline::before { left:50%; top:0; bottom:0; width:2px; height:auto; transform: translateX(-50%) }
  .timeline-item { align-items:flex-start; padding-left:2rem }
  .timeline-dot { position:absolute; left:-11px; top:0 }
  .order-footer { flex-direction: column }
}
</style>
