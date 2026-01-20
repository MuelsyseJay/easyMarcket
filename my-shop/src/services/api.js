// 简单 mock API；开发时替换为真实 axios 请求
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// 商品数据遵循：GoodsID, GoodsName, StoreID, Text, Count, Price, Picture
const mockProducts = [
  { GoodsID: 1, GoodsName: '商品 A', StoreID: 'store-1', Text: '优质商品 A', Count: 50, Price: 99.0, Picture: '/assets/prod-a.jpg' },
  { GoodsID: 2, GoodsName: '商品 B', StoreID: 'store-2', Text: '热销商品 B', Count: 20, Price: 149.0, Picture: '/assets/prod-b.jpg' },
  { GoodsID: 3, GoodsName: '商品 C', StoreID: 'store-1', Text: '实惠商品 C', Count: 100, Price: 29.0, Picture: '/assets/prod-c.jpg' }
]

// 订单数据格式：OrderID, User, Items:[{ GoodsID, Count }], Status, SupplierID
let mockOrders = [
  { OrderID: 101, User: 'alice', Items: [{ GoodsID: 1, Count: 1 }], Status: '已发货', SupplierID: 'supplier-1' },
  { OrderID: 102, User: 'bob', Items: [{ GoodsID: 2, Count: 2 }], Status: '待处理', SupplierID: 'supplier-2' }
]

export default {
  _stateToStatus(n) {
    // Numeric state mapping: 0=submitted/待处理,1=accepted/已接受,2=shipped/已发货, -1=rejected/拒绝
    if (n === 2) return '已发货'
    if (n === 1) return '已接受'
    if (n === -1) return '拒绝'
    return '待处理'
  },
  async login({ email, password, role }) {
    // 尝试调用后端 /api/login（会使用 user 表校验）
    try {
      const res = await fetch('http://localhost:4000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Client-Action': 'login' },
        body: JSON.stringify({ email, password, role })
      })
      if (res.ok) {
        const data = await res.json()
        return data
      }
    } catch (e) {
      console.warn('login: backend /api/login not reachable, falling back to mock', e)
    }

    // fallback mock behavior
    await wait(300)
    const id = email || (arguments[0] && arguments[0].email) || 'guest'
    return { success: true, token: 'mock-token-' + (role || 'user') + '-' + id, role: role || 'user', username: email }
  },

  // 发送邮箱验证码（mock）
  async sendVerificationCode(email) {
    await wait(200)
    // 生成验证码并保存在浏览器内存（用于演示验证）
    const code = String(Math.floor(100000 + Math.random() * 900000))
    if (!globalThis.__VERIFICATION_CODES) globalThis.__VERIFICATION_CODES = {}
    globalThis.__VERIFICATION_CODES[email] = code
    console.debug('[mock] verification code for', email, code)

    // 同时把邮箱发送到 mock 后端以便后端收到请求头/体（记录/回显）
    try {
      await fetch('http://localhost:4000/echo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Client-Action': 'sendVerificationCode' },
        body: JSON.stringify({ action: 'sendVerificationCode', email, code })
      })
    } catch (e) {
      console.warn('Failed to notify mock backend about verification send', e)
    }

    return { success: true }
  },

  async register({ email, username, password, code }) {
    await wait(300)
    // 将注册信息发送到 mock 后端用于记录/回显（前端仍在本地进行验证码校验）
    try {
      await fetch('http://localhost:4000/echo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Client-Action': 'register' },
        body: JSON.stringify({ action: 'register', email, username })
      })
    } catch (e) {
      console.warn('Failed to notify mock backend about register', e)
    }

    const store = globalThis.__VERIFICATION_CODES || {}
    if (!store[email] || store[email] !== code) return { success: false, error: 'invalid_code' }
    // 注册成功，返回 token
    const token = 'mock-token-user-' + (username || email)
    return { success: true, token, username: username || email }
  },

  // 重置密码（mock）：校验验证码并返回新 token
  async resetPassword({ email, code, newPassword }) {
    await wait(300)
    // 同步告知 mock 后端（回显）
    try {
      await fetch('http://localhost:4000/echo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Client-Action': 'resetPassword' },
        body: JSON.stringify({ action: 'resetPassword', email })
      })
    } catch (e) {
      console.warn('Failed to notify mock backend about resetPassword', e)
    }

    const store = globalThis.__VERIFICATION_CODES || {}
    if (!store[email] || store[email] !== code) return { success: false, error: 'invalid_code' }
    // mock: accept any newPassword, 返回 token
    const token = 'mock-token-user-' + email
    return { success: true, token, username: email }
  },
  async fetchProducts() {
    // Try backend first
    try {
      const res = await fetch('http://localhost:4000/api/goods')
      if (res.ok) return await res.json()
    } catch (e) {
      // ignore and fallback
    }
    await wait(200)
    return mockProducts.map(p => ({ ...p }))
  },
  async fetchUserOrders(username) {
    // Try backend (/api/orders?username=)
    try {
      const res = await fetch(`http://localhost:4000/api/orders?username=${encodeURIComponent(username)}`)
        if (res.ok) {
        const rows = await res.json()
        if (rows && rows.length && rows[0].items) {
          // already grouped on server; include numeric state
          return rows.map(r => ({ id: r.id, user: r.user || username, items: r.items || [], status: (this._stateToStatus ? this._stateToStatus(r.state) : r.state), state: (r.state !== undefined ? r.state : (r.State !== undefined ? r.State : null)), supplierId: r.supplierId || r.supplierID || (r.items && r.items[0] && r.items[0].storeId) }))
        }
        // legacy single-row mapping
        return rows.map(r => ({ id: r.OrderID, user: username, items: r.GoodsID ? [{ productId: r.GoodsID, qty: r.Count }] : [], status: (this._stateToStatus ? this._stateToStatus(r.State || r.state) : (r.State || r.state)), state: (r.State !== undefined ? r.State : (r.state !== undefined ? r.state : null)), supplierId: r.StoreID }))
      }
    } catch (e) {}
    await wait(200)
    return mockOrders.filter(o => o.User === username).map(o => ({ id: o.OrderID, user: o.User, items: o.Items ? o.Items.map(it => ({ productId: it.GoodsID, qty: it.Count })) : [], status: o.Status || o.status || '待处理', supplierId: o.SupplierID }))
  },
  async fetchEnterpriseOrders() {
    try {
      const res = await fetch('http://localhost:4000/api/orders')
      if (res.ok) {
        const rows = await res.json()
        if (rows && rows.length && rows[0].items) {
          return rows.map(r => ({ id: r.id, user: r.user || r.UserName || '', items: r.items || [], status: (this._stateToStatus ? this._stateToStatus(r.state) : r.state), state: (r.state !== undefined ? r.state : (r.State !== undefined ? r.State : null)), supplierId: r.supplierId || r.supplierID || (r.items && r.items[0] && r.items[0].storeId) }))
        }
        return rows.map(r => ({ id: r.OrderID, user: r.UserName || r.User || '', items: r.GoodsID ? [{ productId: r.GoodsID, qty: r.Count }] : [], status: (this._stateToStatus ? this._stateToStatus(r.State || r.state) : (r.State || r.state)), state: (r.State !== undefined ? r.State : (r.state !== undefined ? r.state : null)), supplierId: r.StoreID || r.SupplierID }))
      }
    } catch (e) {}
    await wait(200)
    return mockOrders.map(o => ({ id: o.OrderID, user: o.User, items: o.Items ? o.Items.map(it => ({ productId: it.GoodsID, qty: it.Count })) : [], status: o.Status || o.status || '待处理', supplierId: o.SupplierID }))
  },
  async updateOrderStatus(orderId, status) {
    // Try backend first: accept numeric `state` or string `status` mapped server-side
    try {
      const res = await fetch('http://localhost:4000/api/orders/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, status })
      })
      if (res.ok) return await res.json()
    } catch (e) {}
    // fallback mock
    await wait(200)
    const o = mockOrders.find(x => x.OrderID === orderId)
    if (o) o.Status = status
    return { success: !!o }
  },
  async shipOrder(orderId, supplierId) {
    try {
      const res = await fetch('http://localhost:4000/api/orders/ship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, supplierId })
      })
      if (res.ok) return await res.json()
    } catch (e) {}
    await wait(200)
    // fallback: update mockOrders if supplierId matches
    const o = mockOrders.find(x => x.OrderID === orderId && x.SupplierID == supplierId)
    if (o) o.Status = '已发货'
    return { success: !!o }
  },
  async cancelOrder(orderId) {
    // convenience wrapper to cancel (map to '拒绝')
    try {
      const res = await fetch('http://localhost:4000/api/orders/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, status: '拒绝' })
      })
      if (res.ok) return await res.json()
    } catch (e) {}
    await wait(100)
    const o = mockOrders.find(x => x.OrderID === orderId)
    if (o) o.Status = '拒绝'
    return { success: !!o }
  },
  async fetchInventory() {
    try {
      const res = await fetch('http://localhost:4000/api/goods')
      if (res.ok) return await res.json()
    } catch (e) {}
    await wait(200)
    return mockProducts.map(p => ({ ...p }))
  },
  async updateInventory(productId, delta) {
    await wait(200)
    const p = mockProducts.find(x => x.GoodsID === productId)
    if (p) p.Count += delta
    return { success: !!p }
  },
  async fetchSalesStats() {
    await wait(200)
    return { totalSales: 12345.6, orderCount: mockOrders.length }
  }
  ,
  async fetchMiddlemanSalesStats() {
    await wait(200)
    // 统计所有已发货订单总额和数量（可视为中间商完成的销售）
    const shipped = mockOrders.filter(o => o.Status === '已发货')
    const totalSales = shipped.reduce((sum, o) => {
      const orderSum = (o.Items || []).reduce((s, it) => {
        const p = mockProducts.find(x => x.GoodsID === it.GoodsID)
        return s + (p ? p.Price * (it.Count || 0) : 0)
      }, 0)
      return sum + orderSum
    }, 0)
    return { totalSales, orderCount: shipped.length, avgOrder: shipped.length ? +(totalSales / shipped.length).toFixed(2) : 0 }
  }
  ,
  async sendOrderEmail(orderId) {
    await wait(200)
    // legacy: send basic notification
    const o = mockOrders.find(x => x.OrderID === orderId)
    return { success: !!o }
  }
  ,
  async sendOrderEmailWithMessage(orderId, message) {
    // try notify backend echo endpoint for dev visibility
    try {
      await fetch('http://localhost:4000/echo', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'notify', orderId, message })
      })
    } catch (e) {}
    await wait(100)
    return { success: true }
  },
  async sendToSupplier(orderId, supplierId) {
    // If supplierId provided, call legacy endpoint; otherwise call /api/orders/send to auto-dispatch
    try {
      if (!orderId) return { success: false }
      if (supplierId) {
        const res = await fetch('http://localhost:4000/api/orders/send', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId })
        })
        if (res.ok) return await res.json()
      } else {
        const res = await fetch('http://localhost:4000/api/orders/send', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId })
        })
        if (res.ok) return await res.json()
      }
    } catch (e) {}
    await wait(200)
    const o = mockOrders.find(x => x.OrderID === orderId)
    if (!o) return { success: false }
    o.Status = '已确认'
    o.SupplierID = supplierId || o.SupplierID
    return { success: true }
  },
  async fetchSupplierOrders(supplierId) {
    // Try backend first: GET /api/orders?supplierId=...
    try {
      const res = await fetch(`http://localhost:4000/api/orders?supplierId=${encodeURIComponent(supplierId)}`)
      if (res.ok) {
        const rows = await res.json()
        // server returns grouped orders with items and numeric state
        return (rows || []).map(r => ({ id: r.id, user: r.user, items: r.items || [], status: (this._stateToStatus ? this._stateToStatus(r.state) : r.state), supplierId: r.supplierId }))
      }
    } catch (e) {}
    await wait(200)
    return mockOrders.filter(o => o.SupplierID == supplierId && o.Status === '已确认')
  }
  ,
  async createSupplierMockOrder(supplierId, opts = {}) {
    await wait(100)
    const maxId = mockOrders.reduce((m, o) => Math.max(m, o.OrderID), 100)
    const newOrder = {
      OrderID: maxId + 1,
      User: opts.user || 'test-buyer',
      Items: opts.items || [{ GoodsID: 1, Count: 1 }],
      Status: '已确认',
      SupplierID: supplierId
    }
    mockOrders.push(newOrder)
    return { success: true, order: newOrder }
  }
  ,
  async createOrder(username, items) {
    // items: [{ productId, qty, storeId }]
    try {
      const res = await fetch('http://localhost:4000/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, items })
      })
      if (res.ok) return await res.json()
    } catch (e) {}
    // fallback: create mock order(s)
    await wait(200)
    const maxId = mockOrders.reduce((m, o) => Math.max(m, o.OrderID), 100)
    const newOrder = { OrderID: maxId + 1, User: username, Items: (items || []).map(i => ({ GoodsID: i.productId, Count: i.qty })), Status: '已确认', SupplierID: items && items[0] && items[0].storeId }
    mockOrders.push(newOrder)
    return { success: true, orders: [newOrder] }
  },
  async fetchShoppingCart(username) {
    // Try backend: lookup user then fetch shoppingcart by userid
    try {
      const usersRes = await fetch('http://localhost:4000/api/users')
      if (usersRes.ok) {
        const users = await usersRes.json()
        const u = users.find(x => x.UserName === username || x.UserEmail === username)
        if (u) {
          const res = await fetch(`http://localhost:4000/api/shoppingcart?userid=${u.UserID}`)
          if (res.ok) {
            const rows = await res.json()
            return rows.map(r => ({ id: r.ShoppingCartID, productId: r.GoodsID, name: r.GoodsName || '', price: r.Price || (r.TotalPrice && r.Count ? +(r.TotalPrice / r.Count).toFixed(2) : 0), qty: r.Count, storeId: r.StoreID || null }))
          }
        }
      }
    } catch (e) {}
    // fallback localStorage
    await wait(100)
    return JSON.parse(localStorage.getItem('cart') || '[]')
  },
  async getUserId(username) {
    if (!username) return null
    try {
      const res = await fetch('http://localhost:4000/api/users')
      if (res.ok) {
        const users = await res.json()
        const u = users.find(x => x.UserName === username || x.UserEmail === username)
        if (u) return u.UserID
      }
    } catch (e) {}
    return null
  },
  async fetchShoppingCartByUserId(userId) {
    try {
      const res = await fetch(`http://localhost:4000/api/shoppingcart?userid=${userId}`)
      if (res.ok) {
        const rows = await res.json()
        return rows.map(r => ({ id: r.ShoppingCartID, productId: r.GoodsID, name: r.GoodsName || '', price: r.Price || (r.TotalPrice && r.Count ? +(r.TotalPrice / r.Count).toFixed(2) : 0), qty: r.Count, storeId: r.StoreID || null }))
      }
    } catch (e) {}
    return []
  },
  async saveShoppingCartByUserId(userId, cart) {
    try {
      const res = await fetch('http://localhost:4000/api/shoppingcart', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userid: userId, items: cart })
      })
      if (res.ok) return await res.json()
    } catch (e) {}
    return { success: false }
  },
  async fetchProduct(id) {
    if (!id) return null
    // try backend
    try {
      const res = await fetch(`http://localhost:4000/api/goods/${id}`)
      if (res.ok) return await res.json()
    } catch (e) {}
    // fallback: search products
    try {
      const prods = await this.fetchProducts()
      return prods.find(p => p.GoodsID == id) || null
    } catch (e) { return null }
  },
  async getGoodsNameById(id) {
    const p = await this.fetchProduct(id)
    if (!p) return null
    return p.GoodsName || p.GoodsName || p.GoodsID || null
  },
  async saveShoppingCart(username, cart) {
    // Try backend: lookup user then POST cart items
    try {
      const usersRes = await fetch('http://localhost:4000/api/users')
      if (usersRes.ok) {
        const users = await usersRes.json()
        const u = users.find(x => x.UserName === username || x.UserEmail === username)
        if (u) {
          const res = await fetch('http://localhost:4000/api/shoppingcart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userid: u.UserID, items: cart })
          })
          if (res.ok) return await res.json()
        }
      }
    } catch (e) {}
    // fallback: save to localStorage
    localStorage.setItem('cart', JSON.stringify(cart))
    return { success: true }
  }
  ,
  // Stores (suppliers)
  _storeCache: {},
  async fetchStores() {
    if (this._storeCache && Object.keys(this._storeCache).length) return Object.values(this._storeCache)
    try {
      const res = await fetch('http://localhost:4000/api/store')
      if (res.ok) {
        const rows = await res.json()
        rows.forEach(r => { this._storeCache[r.StoreID] = r })
        return rows
      }
    } catch (e) {}
    return []
  },
  async fetchStore(id) {
    if (!id) return null
    if (this._storeCache && this._storeCache[id]) return this._storeCache[id]
    try {
      const res = await fetch(`http://localhost:4000/api/store/${id}`)
      if (res.ok) {
        const row = await res.json()
        this._storeCache[row.StoreID] = row
        return row
      }
    } catch (e) {}
    // fallback: fetch all and find
    const all = await this.fetchStores()
    return all.find(s => s.StoreID == id) || null
  }
  ,
  // 返回给定商品的 StoreID（优先使用本地缓存的商品列表）
  async findStoreIdByGoodsId(goodsId) {
    if (!goodsId) return null
    // try products cache by fetching products
    try {
      const prods = await this.fetchProducts()
      const p = prods.find(x => x.GoodsID == goodsId)
      if (p) return p.StoreID || null
    } catch (e) {}
    return null
  }
}