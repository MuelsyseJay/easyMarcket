<template>
  <div class="inventory-section">
    <div class="section-header">
      <h2>库存管理</h2>
      <div class="inventory-stats">
        <div class="stat-mini">
          <span class="stat-label">总商品数：</span>
          <span class="stat-value">{{ products.length }}</span>
        </div>
        <div class="stat-mini">
          <span class="stat-label">总库存：</span>
          <span class="stat-value">{{ totalStock }}</span>
        </div>
        <div class="stat-mini">
          <span class="stat-label">库存预警：</span>
          <span class="stat-value text-danger">{{ warningCount }}</span>
        </div>
      </div>
    </div>

    <div v-if="loading" class="loading">
      <p>加载中...</p>
    </div>

    <div v-else class="inventory-grid">
      <div v-for="product in products" :key="product.GoodsID" class="inventory-card">
        <div class="card-header">
          <h3 class="product-name">{{ product.GoodsName }}</h3>
          <span
            :class="['stock-badge', product.Count <= 10 ? 'warning' : '']"
          >
            {{ product.Count <= 10 ? '⚠️ 低库存' : '✓ 充足' }}
          </span>
        </div>

        <div class="card-body">
          <div class="stock-display">
            <div class="current-stock">
              <span class="stock-label">当前库存</span>
              <span class="stock-number">{{ product.Count }}</span>
              <span class="stock-unit">件</span>
            </div>
          </div>

          <div class="stock-info">
            <div class="info-row">
              <span class="info-label">商品 ID：</span>
              <span class="info-value">#{{ product.GoodsID }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">单价：</span>
              <span class="info-value">¥{{ product.Price }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">库存价值：</span>
              <span class="info-value">¥{{ (product.Count * product.Price).toFixed(2) }}</span>
            </div>
          </div>
        </div>

        <div class="card-footer">
          <div class="adjustment-controls">
            <label>调整数量：</label>
            <div class="control-group">
              <button @click="changeStock(product, -5)" class="btn-adjust">−5</button>
              <button @click="changeStock(product, -1)" class="btn-adjust">−1</button>
              <input
                type="number"
                v-model.number="adjustmentValues[product.GoodsID]"
                class="adjustment-input"
                placeholder="输入数字"
              />
              <button @click="changeStock(product, 1)" class="btn-adjust">+1</button>
              <button @click="changeStock(product, 5)" class="btn-adjust">+5</button>
            </div>
          </div>
          <button @click="applyAdjustment(product)" class="btn btn-sm btn-success">
            💾 应用
          </button>
        </div>
      </div>
    </div>

    <div v-if="successMsg" class="alert alert-success">
      ✓ {{ successMsg }}
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '../../services/api'

const products = ref([])
const loading = ref(true)
const adjustmentValues = ref({})
const successMsg = ref('')

const totalStock = computed(() =>
  products.value.reduce((sum, p) => sum + (p.Count || 0), 0)
)

const warningCount = computed(() =>
  products.value.filter(p => (p.Count || 0) <= 10).length
)

const props = defineProps({ storeId: { type: [String, Number], default: null } })

onMounted(async () => {
  let list = await api.fetchInventory()
  if (props.storeId) {
    list = list.filter(p => String(p.StoreID) === String(props.storeId))
  }
  products.value = list
  products.value.forEach(p => {
    adjustmentValues.value[p.GoodsID] = 0
  })
  loading.value = false
})

async function changeStock(product, delta) {
  await api.updateInventory(product.GoodsID, delta)
  product.Count = (product.Count || 0) + delta
  adjustmentValues.value[product.GoodsID] = 0
  showSuccess(`库存已调整，${product.GoodsName} 现有 ${product.Count} 件`)
}

async function applyAdjustment(product) {
  const delta = adjustmentValues.value[product.GoodsID]
  if (delta !== 0) {
    await changeStock(product, delta)
  }
}

function showSuccess(msg) {
  successMsg.value = msg
  setTimeout(() => {
    successMsg.value = ''
  }, 2000)
}
</script>

<style scoped>
.inventory-section {
  width: 100%;
}

.section-header {
  margin-bottom: 2rem;
}

.section-header h2 {
  margin: 0 0 1rem 0;
}

.inventory-stats {
  display: flex;
  gap: 2rem;
  flex-wrap: wrap;
}

.stat-mini {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
}

.stat-label {
  font-weight: 600;
  color: #6c757d;
}

.stat-value {
  font-size: 1.25rem;
  font-weight: 700;
  color: #28a745;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #6c757d;
}


    .inventory-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 0.6rem;
}

.inventory-card {
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
  transition: all 0.18s ease;
}

.inventory-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transform: translateY(-2px);
}

.card-header {
  background: linear-gradient(135deg, #22c55e 0%, #10b981 100%);
  color: white;
  padding: 0.45rem 0.6rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.product-name {
  margin: 0;
  font-size: 0.98rem;
}

.stock-badge {
  padding: 0.25rem 0.6rem;
  background: rgba(255, 255, 255, 0.24);
  border-radius: 16px;
  font-size: 0.8rem;
  font-weight: 600;
}

.stock-badge.warning {
  background: #f59e0b;
  color: white;
}

.card-body {
  padding: 0.45rem 0.6rem;
}

.stock-display {
  text-align: center;
  margin-bottom: 0.45rem;
  padding: 0.35rem;
  background: #f8f9fa;
  border-radius: 6px;
}

.current-stock {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stock-label { font-size: 0.72rem; color:#6c757d; margin-bottom:0.2rem }
.stock-number { font-size: 1.0rem; font-weight:700; color:#16a34a; line-height:1 }
.stock-unit { font-size:0.8rem; color:#6c757d; margin-left:0.08rem }

.stock-info {
  display: grid;
  gap: 0.5rem;
}

.info-row { display:flex; justify-content:space-between; padding:0.35rem; background:#f8f9fa; border-radius:6px }

.info-label {
  font-weight: 600;
  color: #6c757d;
}

.info-value {
  color: #2c3e50;
  font-weight: 600;
}

.card-footer { padding: 0.45rem; border-top: 1px solid #eef2f6 }

.adjustment-controls { margin-bottom:0.4rem }

.adjustment-controls label { display:block; font-weight:600; margin-bottom:0.25rem; color:#2c3e50 }
.control-group { display:flex; gap:0.3rem; align-items:center; flex-wrap:wrap }
.btn-adjust { width:28px; height:28px; padding:0; border:2px solid #eef2f6; background:white; border-radius:6px; cursor:pointer; font-weight:600; color:#16a34a; transition:all 0.16s ease; flex-shrink:0 }
.btn-adjust:hover { background:#16a34a; color:white; border-color:#16a34a }
.adjustment-input { width:48px; padding:0.28rem; border:2px solid #eef2f6; border-radius:6px; font-size:0.85rem; text-align:center }
.adjustment-input:focus { border-color:#16a34a; outline:none }

.card-footer button {
  width: 100%;
}

.alert {
  margin-top: 1rem;
}

@media (max-width: 768px) {
  .inventory-grid {
    grid-template-columns: 1fr;
  }

  .inventory-stats {
    flex-direction: column;
    gap: 0.75rem;
  }

  .control-group {
    justify-content: space-between;
  }

  .adjustment-input {
    flex: 1;
    min-width: 100px;
  }
}
</style>