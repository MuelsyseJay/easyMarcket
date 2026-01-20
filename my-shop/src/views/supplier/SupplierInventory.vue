<template>
  <section class="supplier-inventory">
    <div class="panel">
      <div class="panel-head">
        <h3>库存管理</h3>
        <div class="small">供应商 ID：{{ supplierId }}</div>
      </div>
      <div class="panel-body">
        <Inventory :store-id="supplierId" />
      </div>
    </div>
  </section>
</template>

<script setup>
import { useRoute } from 'vue-router'
import Inventory from '../enterprise/Inventory.vue'

const route = useRoute()
const supplierId = route.params.supplierId
</script>

<style scoped>
.panel { background:white; border-radius:10px; padding:1rem; box-shadow: 0 8px 24px rgba(15,23,42,0.06) }
.panel-head { border-bottom:1px solid #eef2ff; padding-bottom:0.5rem; margin-bottom:0.75rem }
.panel-head h3 { margin:0 }
.small { color:#64748b; font-size:0.85rem }
</style>