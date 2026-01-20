<template>
  <div class="orders-section">
    <div class="section-header">
      <h2>订单历史</h2>
    </div>

    <div v-if="loading" class="loading">
      <p>加载中...</p>
    </div>

    <div v-else-if="orders.length === 0" class="empty-state">
      <div class="empty-state-icon">📭</div>
      <h3>暂无订单</h3>
      <p>您还没有任何订单</p>
      <router-link to="/user/products" class="btn">去购物</router-link>
    </div>

    <div v-else>
      <div class="orders-grid">
        <div v-for="order in orders" :key="order.id" class="order-card">
          <div class="order-header">
            <div class="order-id">
              <span class="label">订单号：</span>
              <span class="value">#{{ order.id }}</span>
            </div>
            <span :class="getStatusBadgeClass(order.status)" class="badge">
              {{ order.status === '拒绝' ? '已取消' : order.status }}
            </span>
          </div>

          <div class="order-body">
            <div class="order-info-row">
              <span class="info-label">👤 买家：</span>
              <span class="info-value">{{ order.user }}</span>
            </div>

            <div class="order-items">
              <p class="items-label">📦 商品：</p>
              <ul class="items-list">
                <li v-for="item in order.items" :key="item.productId" class="item">
                  {{ item.name || ('商品 #' + item.productId) }} × {{ item.qty }}
                </li>
              </ul>
            </div>

            <div class="order-timeline">
              <div class="timeline-item">
                <div class="timeline-dot" :class="order.status !== '待处理' ? 'done' : ''"></div>
                <div class="timeline-label">
                  <span>订单创建</span>
                  <small>{{ formatDate(order.time || order.Time) }}</small>
                </div>
              </div>
              <div class="timeline-item">
                <div class="timeline-dot" :class="['已接受', '已发货'].includes(order.status) ? 'done' : ''"></div>
                <div class="timeline-label">
                  <span>已接受</span>
                </div>
              </div>
              <div class="timeline-item">
                <div class="timeline-dot" :class="order.status === '已发货' ? 'done' : ''"></div>
                <div class="timeline-label">
                  <span>已发货</span>
                </div>
              </div>
            </div>
          </div>

          <div class="order-footer">
            <button class="btn btn-sm btn-outline">查看详情</button>
            <button v-if="order.status === '已发货'" class="btn btn-sm">确认收货</button>
            <button v-if="order.status !== '已发货' && order.status !== '已接受' && order.status !== '拒绝'" @click="cancel(order)" class="btn btn-sm btn-danger">取消订单</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '../../services/api'
import { useAuthStore } from '../../stores/auth'

const orders = ref([])
const loading = ref(true)
const auth = useAuthStore()

onMounted(async () => {
  const all = await api.fetchUserOrders(auth.username)
  // order history shows shipped and cancelled orders
  orders.value = (all || []).filter(o => o.status === '已发货' || o.status === '拒绝')
  loading.value = false
})

async function cancel(order) {
  if (order.status === '已发货' || order.status === '已接受') { alert('已接受或已发货订单无法取消'); return }
  if (!confirm('确定要取消此订单吗？')) return
  const res = await api.cancelOrder(order.id)
  if (res && res.success) {
    order.status = '拒绝'
  } else {
    alert('取消订单失败，请稍后重试')
  }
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
.orders-section {
  width: 100%;
}

.section-header {
  margin-bottom: 2rem;
}

.section-header h2 {
  margin: 0;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #6c757d;
}

.orders-grid {
  display: grid;
  gap: 1.5rem;
}

.order-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
}

.order-card:hover {
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
}

.order-header {
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
  padding: 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 2px solid #e9ecef;
}

.order-id {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.label {
  font-weight: 600;
  color: #6c757d;
}

.value {
  font-size: 1.1rem;
  font-weight: 700;
  color: #2c3e50;
}

.badge {
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.875rem;
  font-weight: 600;
}

.order-body {
  padding: 1.5rem;
}

.order-info-row {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.info-label {
  font-weight: 600;
  color: #6c757d;
}

.info-value {
  color: #2c3e50;
}

.order-items {
  margin: 1.5rem 0;
}

.items-label {
  font-weight: 600;
  margin: 0 0 0.5rem 0;
}

.items-list {
  list-style: none;
  padding-left: 1rem;
}

.item {
  padding: 0.4rem 0;
  color: #6c757d;
  position: relative;
  padding-left: 1.5rem;
}

.item::before {
  content: '▪';
  position: absolute;
  left: 0;
  color: #667eea;
}

.order-timeline {
  margin: 1.5rem 0;
  padding: 1rem;
  background: #f8f9fa;
  border-radius: 8px;
  display: flex;
  justify-content: space-around;
  position: relative;
}

.order-timeline::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 1rem;
  right: 1rem;
  height: 2px;
  background: #e9ecef;
  transform: translateY(-50%);
  z-index: 1;
}

.timeline-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  z-index: 2;
  flex: 1;
}

.timeline-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: white;
  border: 3px solid #e9ecef;
  margin-bottom: 0.5rem;
  transition: all 0.3s ease;
}

.timeline-dot.done {
  background: #28a745;
  border-color: #28a745;
}

.timeline-label {
  text-align: center;
  font-size: 0.85rem;
}

.timeline-label span {
  font-weight: 600;
  color: #2c3e50;
  display: block;
}

.timeline-label small {
  color: #6c757d;
  display: block;
  margin-top: 0.25rem;
}

.order-footer {
  padding: 1rem 1.5rem;
  border-top: 1px solid #e9ecef;
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
}

.order-footer button {
  flex: 1;
  max-width: 150px;
}

@media (max-width: 768px) {
  .order-header {
    flex-direction: column;
    gap: 0.5rem;
    align-items: flex-start;
  }

  .order-timeline {
    flex-direction: column;
  }

  .order-timeline::before {
    left: 50%;
    top: 0;
    bottom: 0;
    width: 2px;
    height: auto;
    transform: translateX(-50%);
  }

  .timeline-item {
    align-items: flex-start;
    padding-left: 2rem;
  }

  .timeline-dot {
    position: absolute;
    left: -11px;
    top: 0;
  }

  .timeline-label {
    text-align: left;
  }

  .order-footer {
    flex-direction: column;
  }

  .order-footer button {
    max-width: none;
  }
}
</style>