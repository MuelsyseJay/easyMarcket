import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '../services/api'
import { useAuthStore } from './auth'

export const useCartStore = defineStore('cart', () => {
  const items = ref([])
  const auth = useAuthStore()
  let userId = null

  async function resolveUserId() {
    if (!auth.isLoggedIn) { userId = null; return null }
    if (userId) return userId
    try {
      userId = await api.getUserId(auth.username)
      return userId
    } catch (e) { return null }
  }

  async function load() {
    if (auth.isLoggedIn) {
      try {
        const uid = await resolveUserId()
        if (uid) {
          const rows = await api.fetchShoppingCartByUserId(uid)
          items.value = rows || []
          return
        }
        // if no uid, fallback to username lookup
        const rows = await api.fetchShoppingCart(auth.username)
        items.value = rows || []
        return
      } catch (e) {
        // fallback to localStorage
      }
    }
    try {
      items.value = JSON.parse(localStorage.getItem('cart') || '[]')
    } catch (e) {
      items.value = []
    }
  }

  async function save() {
    if (auth.isLoggedIn) {
      try {
        const uid = await resolveUserId()
        if (uid) {
          await api.saveShoppingCartByUserId(uid, items.value)
          return
        }
        await api.saveShoppingCart(auth.username, items.value)
        return
      } catch (e) {
        // fallback to localStorage
      }
    }
    localStorage.setItem('cart', JSON.stringify(items.value))
  }

  function find(productId) {
    return items.value.find(i => i.productId === productId)
  }

  async function addItem(item) {
    const existing = find(item.productId)
    if (existing) {
      existing.qty += item.qty || 1
    } else {
      items.value.push({ productId: item.productId, name: item.name || '', price: item.price || 0, qty: item.qty || 1, storeId: item.storeId || null })
    }
    await save()
  }

  async function increase(productId) {
    const e = find(productId)
    if (e) {
      e.qty++
      await save()
    }
  }

  async function decrease(productId) {
    const e = find(productId)
    if (e && e.qty > 1) {
      e.qty--
      await save()
    }
  }

  async function remove(productId) {
    const idx = items.value.findIndex(i => i.productId === productId)
    if (idx >= 0) {
      items.value.splice(idx, 1)
      await save()
    }
  }

  async function clear() {
    items.value = []
    await save()
  }

  function totalItems() {
    return items.value.reduce((s, it) => s + (it.qty || 0), 0)
  }

  function subtotal() {
    return items.value.reduce((s, it) => s + (it.qty || 0) * (it.price || 0), 0)
  }

  // init: load once and listen to storage events for cross-tab sync
  function init() {
    load()
    // if user later logs in, synchronize local cart to DB once
    window.addEventListener('storage', async (e) => {
      if (e.key === 'username') {
        // attempt to push local cart into DB when username changes (login)
        const newUser = e.newValue
        if (newUser) {
          try {
            const uid = await api.getUserId(newUser)
            if (uid) {
              const local = JSON.parse(localStorage.getItem('cart') || '[]')
              if (local && local.length) await api.saveShoppingCartByUserId(uid, local)
              // after syncing, clear localStorage cart to avoid duplication
              localStorage.removeItem('cart')
            }
          } catch (e) {}
        }
      }
    })
    window.addEventListener('storage', (e) => {
      if (e.key === 'cart') load()
    })
  }

  return { items, load, save, addItem, increase, decrease, remove, clear, totalItems, subtotal, init }
})
