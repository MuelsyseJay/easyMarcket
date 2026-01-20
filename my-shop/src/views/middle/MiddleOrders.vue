<template>
  <div class="middle-orders">
    <div class="orders-head">
      <h3>订单处理</h3>
    </div>

    <div v-if="loading" class="empty">加载中...</div>
    <div v-else-if="orders.length===0" class="empty">暂无待处理订单</div>

    <div v-else class="orders-list">
      <div v-for="o in orders" :key="o.id" class="order-item">
        <div class="order-meta">
          <strong>订单 #{{ o.id }}</strong>
          <div class="muted">买家：{{ o.user }} • 商品数：{{ o.items.length }}</div>
        </div>
        <div class="order-actions">
          <button @click="acceptAndSend(o)" :class="['btn-accept', { 'btn-sent': o.state === 1 }]" :disabled="o._sending">接受并发送</button>
          <button @click="rejectOrder(o)" class="btn-reject" :disabled="o._sending">拒绝并通知</button>
        </div>
      </div>
    </div>

    <div v-if="msg" class="msg">{{ msg }}</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '../../services/api'

const orders = ref([])
const loading = ref(true)
const msg = ref('')

onMounted(async () => {
  const res = await api.fetchEnterpriseOrders()
  // 中间商应处理的：所有未发货且未被拒绝的订单（包括待处理与已确认）
  orders.value = (res || []).filter(o => o.status !== '已发货' && o.status !== '拒绝')
  loading.value = false
})

async function acceptAndSend(o) {
  // Optimistic update: mark as sending and set state=1 immediately so button turns green
  if (o._sending) return
  o._sending = true
  const prevState = o.state
  o.state = 1
  try {
    const r = await api.sendToSupplier(o.id)
    await api.sendOrderEmail(o.id)
    if (r && r.success) {
      o.status = '已确认'
      if (r.suppliers && r.suppliers.length) o.supplierId = r.suppliers[0]
      msg.value = `订单 #${o.id} 已发送给供应商并通知客户`
    } else {
      // revert optimistic state on failure
      o.state = prevState
      msg.value = `订单 #${o.id} 转发失败`
    }
  } catch (e) {
    o.state = prevState
    msg.value = `订单 #${o.id} 转发失败`
  } finally {
    o._sending = false
    setTimeout(()=> msg.value = '', 3000)
  }
}

async function rejectOrder(o) {
  if (o._sending) return
  o._sending = true
  const prevState = o.state
  // optimistic: mark as rejected so UI updates immediately
  o.state = -1
  o.status = '拒绝'
  try {
    const res = await api.updateOrderStatus(o.id, '拒绝')
    await api.sendOrderEmailWithMessage(o.id, '订单被拒绝，金额已退还')
    msg.value = `订单 #${o.id} 已拒绝并通知客户`
  } catch (e) {
    // revert
    o.state = prevState
    o.status = (prevState === 1 ? '已接受' : (prevState === 2 ? '已发货' : '待处理'))
    msg.value = `订单 #${o.id} 拒绝失败`
  } finally {
    o._sending = false
    setTimeout(()=> msg.value = '', 3000)
  }
}
</script>

<style scoped>
.orders-head { margin-bottom:0.75rem }
.orders-list { display:flex; flex-direction:column; gap:0.6rem }
.order-item { display:flex; justify-content:space-between; align-items:center; padding:0.9rem; background:#fff; border-radius:10px; box-shadow:0 8px 20px rgba(2,6,23,0.06) }
.order-meta strong { display:block }
.muted { color:#64748b; font-size:0.9rem }
.order-actions { display:flex; gap:0.6rem }
.btn-accept { background:linear-gradient(90deg,#f59e0b,#f97316); color:white; padding:0.45rem 0.8rem; border-radius:8px; border:none }
.btn-sent { background:linear-gradient(90deg,#16a34a,#059669) !important }
.btn-reject { background:linear-gradient(90deg,#ef4444,#dc2626); color:white; padding:0.45rem 0.8rem; border-radius:8px; border:none }
.empty { color:#64748b; padding:1rem; background:#f8fafc; border-radius:8px; text-align:center }
.msg { margin-top:0.6rem; color:#78350f; background:#fff7ed; padding:0.6rem; border-radius:8px }
</style>
