<template>
  <div class="products-section">
    <div class="section-header">
      <h2>商品列表</h2>
      <div class="search-box">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索商品..."
          class="search-input"
        />
      </div>
    </div>

    <div v-if="loading" class="loading">
      <p>加载中...</p>
    </div>

    <div v-else-if="filteredProducts.length === 0" class="empty-state">
      <div class="empty-state-icon">📭</div>
      <h3>暂无商品</h3>
      <p>没有找到相应的商品</p>
    </div>

    <div v-else class="products-grid">
      <div v-for="product in filteredProducts" :key="product.GoodsID" class="product-card">
        <div class="product-header">
          <img v-if="product.Picture" :src="product.Picture" alt="" style="width:48px;height:48px;border-radius:6px;object-fit:cover" />
          <div v-else class="product-icon">📦</div>
          <span v-if="(product.Count || 0) <= 10" class="stock-warning">库存紧张</span>
        </div>

              <div class="product-body">
                <h3 class="product-name">{{ product.GoodsName }}</h3>
                <p class="product-description">{{ product.Text || '优质商品，值得购买' }}</p>
                <div class="product-supplier">
                  <small>供货商：
                    <span v-if="storesMap[product.StoreID]">{{ storesMap[product.StoreID].StoreName }}</span>
                    <span v-else>加载中...</span>
                  </small>
                </div>

          <div class="product-price">
            <span class="price">¥{{ product.Price }}</span>
          </div>

          <div class="product-stock">
            <span class="stock-label">库存：</span>
            <span :class="{ 'text-danger': (product.Count || 0) <= 10 }">
              {{ product.Count || 0 }} 件
            </span>
          </div>
        </div>

        <div class="product-footer">
          <button
            @click="addToCart(product)"
            :disabled="(product.Count || 0) === 0"
            class="btn btn-sm"
          >
            {{ (product.Count || 0) > 0 ? '🛒 加入购物车' : '库存不足' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="notification" class="notification" :class="notificationClass">
      {{ notification }}
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onActivated, computed } from 'vue'
import api from '../../services/api'
import { useCartStore } from '../../stores/cart'
import { reactive } from 'vue'

const products = ref([])
const loading = ref(true)
const searchQuery = ref('')
const notification = ref('')
const notificationClass = ref('')

const filteredProducts = computed(() => {
  return products.value.filter(p =>
    (p.GoodsName || '').toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

const cartStore = useCartStore()

const storesMap = reactive({})

async function loadProducts() {
  loading.value = true
  products.value = await api.fetchProducts()
  // load stores cache
  const stores = await api.fetchStores()
  stores.forEach(s => { storesMap[s.StoreID] = s })
  loading.value = false
}

onMounted(() => { loadProducts(); cartStore.init() })
onActivated(loadProducts)

function addToCart(product) {
  if ((product.Count || 0) === 0) return
  cartStore.addItem({ productId: product.GoodsID, name: product.GoodsName, price: product.Price, qty: 1, storeId: product.StoreID })
  notification.value = `✓ "${product.GoodsName}" 已加入购物车`
  notificationClass.value = 'success'
  setTimeout(() => { notification.value = '' }, 2000)
}
</script>

<style scoped>
.products-section {
  width: 100%;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  flex-wrap: wrap;
  gap: 1rem;
}

.section-header h2 {
  margin: 0;
}

.search-box {
  flex: 0 0 300px;
}

.search-input {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  font-size: 1rem;
  transition: all 0.3s ease;
}

.search-input:focus {
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #6c757d;
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
}

.product-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
  display: flex;
  flex-direction: column;
}

.product-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.product-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  position: relative;
}

.product-icon {
  font-size: 2.5rem;
}

.stock-warning {
  background: #ffc107;
  color: white;
  padding: 0.3rem 0.7rem;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 600;
}

.product-body {
  padding: 1.5rem;
  flex: 1;
}

.product-name {
  font-size: 1.1rem;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 0.5rem 0;
}

.product-description {
  color: #6c757d;
  font-size: 0.9rem;
  margin: 0 0 1rem 0;
}

.product-price {
  margin-bottom: 1rem;
}

.price {
  font-size: 1.75rem;
  font-weight: 700;
  color: #667eea;
}

.product-stock {
  font-size: 0.9rem;
  color: #6c757d;
}

.stock-label {
  font-weight: 600;
}

.product-footer {
  padding: 1rem 1.5rem;
  border-top: 1px solid #e9ecef;
}

.product-footer button {
  width: 100%;
}

.notification {
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  padding: 1rem 1.5rem;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  animation: slideIn 0.3s ease;
}

.notification.success {
  background: #d4edda;
  color: #155724;
  border-left: 4px solid #28a745;
}

@keyframes slideIn {
  from {
    transform: translateX(400px);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

@media (max-width: 768px) {
  .section-header {
    flex-direction: column;
  }

  .search-box {
    flex: 1;
    width: 100%;
  }

  .products-grid {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  }

  .notification {
    bottom: 1rem;
    right: 1rem;
    left: 1rem;
  }
}
</style>