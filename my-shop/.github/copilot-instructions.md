# 电商平台前端开发指南

## 项目概述
Vue 3 + Vite 双系统电商前端应用，支持**用户系统**和**企业系统**两个独立的角色体系。

## 架构

### 核心技术栈
- **Vue 3** (Composition API) + **Vite**：快速开发和构建
- **Pinia**：状态管理（认证状态）
- **Vue Router 4**：路由与权限守卫
- **Axios**：HTTP 请求（备用）

### 关键目录结构
```
src/
├── router/index.js        # 路由定义 + 全局守卫（权限检查）
├── stores/auth.js         # Pinia 认证状态（token/role/username）
├── services/api.js        # Mock API 层（后期替换为真实后端）
├── views/
│   ├── Login.vue          # 统一登录入口
│   ├── user/              # 用户功能区（ProductList、Cart、OrderHistory）
│   └── enterprise/        # 企业功能区（Orders、Inventory、SalesStats）
└── components/
    └── NavBar.vue         # 全局导航栏
```

## 关键设计模式

### 权限与角色管理
- **登录后赋予角色**：`useAuthStore()` 持久化 token + role（localStorage）
- **路由守卫**：`router.beforeEach()` 在 [router/index.js](src/router/index.js#L39-L55) 中检查 `meta.requiresAuth` 和 `meta.allowedRoles`
- **非授权处理**：若用户角色不匹配路由的 `allowedRoles`，重定向至登录
- **两个主路由**：`/user` 和 `/enterprise`，各有独立子路由（见 [router/index.js#L16-L40](src/router/index.js#L16-L40)）

### API 与数据层
- [services/api.js](src/services/api.js)：当前为 Mock API，后期改为真实 axios 调用
- **Mock 特征**：使用 `wait()` 模拟延迟，支持本地测试
- **数据来源**：`mockProducts`（商品）、`mockOrders`（订单）可直接修改或替换为数据库查询

### 状态管理（Pinia）
- **单一 store**：[stores/auth.js](src/stores/auth.js) 管理登录状态
- **持久化**：localStorage 存储 token、role、username
- **登录流程**：调用 API → 验证 → 保存状态 → 路由跳转
- **登出流程**：清空状态 + localStorage → 回到登录页

## 开发流程

### 启动与构建
```bash
npm install    # 安装依赖
npm run dev    # 开发模式（Vite dev server）
npm run build  # 生产构建（dist/）
npm run preview # 预览生产版本
```

### 常见开发任务

#### 添加新页面
1. 在 `views/` 或 `views/{user|enterprise}/` 下创建 `.vue` 文件
2. 在 [router/index.js](src/router/index.js) 中导入并添加路由配置
3. 为需要权限保护的路由添加 `meta: { requiresAuth: true, allowedRoles: ['user'|'enterprise'] }`

#### 添加 API 接口
1. 在 [services/api.js](src/services/api.js) 中添加 mock 方法或 axios 调用
2. 在组件中导入 `api` 并调用相应方法
3. 使用 Pinia store 管理返回数据（如需持久化）

#### 界面跨系统通信
- **不同系统不互通**：用户系统 (`/user`) 和企业系统 (`/enterprise`) 路由隔离，通过权限守卫防止越权
- **共享组件**：NavBar、样式表在 [src/assets/styles.css](src/assets/styles.css) 中定义

## 项目约定

### 命名规范
- 组件文件：**PascalCase**（如 `NavBar.vue`）
- Store 模块：**camelCase** + `useXxxStore` 命名（如 `useAuthStore`）
- 路由名称：使用 `name` 属性以便 `router.push({ name: '...' })` 引用

### 数据流
1. **模板** → 事件绑定方法
2. **方法** → 调用 API 或 Pinia action
3. **Pinia** → 更新状态
4. **模板** → 通过 getter 或直接引用重新渲染

### 样式管理
- 全局样式：[src/assets/styles.css](src/assets/styles.css)
- 组件样式：在 `.vue` 文件中使用 `<style scoped>`
- 无 CSS 预处理器配置（后期可添加 Sass/Tailwind）

## 后续演进建议

- **真实后端集成**：替换 [services/api.js](src/services/api.js) 中的 Mock 为生产 API
- **更多 store**：考虑为购物车、订单等添加独立 Pinia store
- **错误处理**：统一 API 错误处理中间件
- **测试框架**：集成 Vitest 或 Jest + Vue Test Utils

## 快速参考
- **修改认证逻辑**：[stores/auth.js](src/stores/auth.js)
- **修改权限守卫**：[router/index.js](src/router/index.js#L39-L55) 的 `beforeEach` 钩子
- **修改 API 接口**：[services/api.js](src/services/api.js)
- **添加全局样式**：[src/assets/styles.css](src/assets/styles.css)
