# 戏说商城（Xishuo Mall）— Vue 3 + TypeScript + SQLite 全栈电商系统

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3.5-4FC08D?style=flat-square&logo=vue.js&logoColor=white" alt="Vue 3.5" />
  <img src="https://img.shields.io/badge/TypeScript-5.7_Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.7" />
  <img src="https://img.shields.io/badge/Vite-6.2-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 6.2" />
  <img src="https://img.shields.io/badge/Pinia-3.0-FFD859?style=flat-square&logo=pinia&logoColor=black" alt="Pinia 3" />
  <img src="https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white" alt="Express 4" />
  <img src="https://img.shields.io/badge/SQLite-Node_Native_WAL-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="Node Native SQLite" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D22.5.0-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js >=22.5.0" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" /></a>
</p>

> 一个**零外部数据库依赖、克隆即跑**的前后端分离全栈电商平台与商家管理后台。  
> 前端基于 **Vue 3 (`<script setup lang="ts">`) + Pinia 3 + Vue Router 4 + Vite 6**，后端基于 **Express 4 + Node.js 原生内置 `node:sqlite`（WAL 事务模式）**，无需单独安装配置 MySQL 或 Redis，一条命令即可完整运行商城前台购物闭环与商家后台管理系统。

---

## 目录

- [一、一步到位：环境配置与快速启动](#一一步到位环境配置与快速启动)
- [二、实机界面预览](#二实机界面预览)
- [三、核心功能概览](#三核心功能概览)
- [四、系统架构与业务状态流转](#四系统架构与业务状态流转)
- [五、前后台实时联动与数据安全设计](#五前后台实时联动与数据安全设计)
- [六、数据库表结构（13 张表）](#六数据库表结构13-张表)
- [七、后端 API 接口清单](#七后端-api-接口清单)
- [八、项目目录结构](#八项目目录结构)
- [九、常见问题排查](#九常见问题排查)

---

## 一、一步到位：环境配置与快速启动

本项目直接调用 Node.js 官方内置的 `node:sqlite` 存储引擎，**不需要安装 MySQL / PostgreSQL / Redis，也不需要安装 Python 或 Visual Studio C++ 编译工具链**。只要装好符合版本要求的 Node.js，三步即可跑通全部前后台功能。

### 1. 环境准备（必看）

| 软件依赖 | 版本要求 | 说明 |
| --- | --- | --- |
| **Node.js** | **`>= 22.5.0`**（推荐 **v22.12+ LTS** 或 **v24.x**） | `node:sqlite` 为 Node.js `22.5.0` 起内置的原生模块，**Node 18 / 20 无法运行后端** |
| **npm** | `>= 10.x` | 安装 Node.js 时会自动附带，无需单独安装 |
| **操作系统** | Windows 10/11 · macOS · Linux | 全平台兼容 |

#### 如何安装或升级 Node.js？

- **Windows（推荐任选其一）**：
  - 方式 A（官网安装包）：前往 [Node.js 官网](https://nodejs.org/) 下载并安装 **v22 LTS** 或 **v24 Current** `.msi` 安装包（一路默认下一步即可）。
  - 方式 B（终端一行命令安装）：打开 PowerShell 执行：
    ```powershell
    winget install OpenJS.NodeJS.LTS
    ```
- **macOS / Linux（使用 nvm 或 brew）**：
  ```bash
  # 使用 nvm
  nvm install 22 && nvm use 22

  # 或 macOS Homebrew
  brew install node@22
  ```

安装完成后，打开终端验证版本号（确认主版本 `>= 22.5.0`）：

```bash
node -v   # 示例输出：v22.14.0 或 v24.x.x
npm -v    # 示例输出：10.x.x
```

---

### 2. 下载安装与一键启动

在终端中依次执行以下 3 条命令：

```bash
# 第一步：克隆仓库并进入项目根目录（建仓后将 <your-username> 替换为你的 GitHub 用户名）
git clone https://github.com/<your-username>/xishuo-mall-vue3.git
cd xishuo-mall-vue3

# 第二步：安装前后端全部依赖
npm install

# 第三步：一键同时启动后端 API 服务与前端开发服务器
npm run dev
```

看到终端同时输出以下两行提示即代表启动成功：
- `[api] [mall-server] Local Express API running at http://127.0.0.1:3000 | Storage: SQLite (Node v22.x / v24.x node:sqlite) (WAL)`
- `[web] Local: http://localhost:8080/`

> **首次启动自动初始化**：后端第一次启动时会自动创建 `server/data/mall.db` 数据库文件，建好全部 13 张数据表、索引、70 款多规格商品目录及预置演示账号，无需手动导入任何 `.sql` 文件。

---

### 3. 访问地址与预置演示账号

启动后在浏览器打开 **`http://localhost:8080/`** 即可体验：

| 入口 / 角色 | 地址 / 登录凭证 | 权限与说明 |
| --- | --- | --- |
| **商城前台首页** | `http://localhost:8080/` | 游客可自由浏览、搜索与看详情；加购、收藏与下单自动引导登录 |
| **商家管理后台** | `http://localhost:8080/#/admin/dashboard` | 在登录页切换至「管理员后台」标签登录进入 |
| **预置买家账号** | 账号：`13800138000` &nbsp;密码：`123456` | 可体验加购、收藏、地址管理、下单支付、确认收货、评价与申请售后；也支持在注册页获取验证码注册新号 |
| **预置管理员账号** | 账号：`admin` &nbsp;密码：`admin123` | 拥有经营概览、商品上下架与传图、订单发货与售后退款审核、用户管理、评价管理、操作记录全部权限 |

### 4. 其他常用脚本命令

```bash
npm run dev         # 开发模式：并行启动 Express 后端 (3000 端口) + Vite 前端 (8080 端口)
npm run server      # 仅启动本地 Express + SQLite 后端服务 (http://127.0.0.1:3000；若已 build 则自动托管 dist/)
npm run dev:web     # 仅启动 Vite 前端服务 (http://localhost:8080，自动代理 /api -> 127.0.0.1:3000)
npm run typecheck   # 运行 vue-tsc --noEmit 执行全量 TypeScript 严格类型检查
npm run build       # 类型检查通过后打包生产环境静态产物至 dist/
npm run preview     # 本地预览打包后的生产环境前端产物 (http://localhost:4173，需同时运行后端)
```

---

## 二、实机界面预览

### 1. 商城前台（买家端）

<details open>
  <summary><b>商城首页首屏（15 大类三级分类导航 · 动态国补轮播 · 今日必抢整点倒计时 · 账号设置与收藏入口）</b></summary>
  <br/>
  <p align="center">
    <img src="docs/screenshots/storefront-home.png" width="92%" alt="戏说商城首页" />
  </p>
</details>

<table>
  <tr>
    <td width="50%" align="center">
      <b>国家补贴专场（一级能效家电 / 数码 15% 立减）</b><br/><br/>
      <img src="docs/screenshots/subsidy-zone.png" alt="国家补贴专场" />
    </td>
    <td width="50%" align="center">
      <b>今日必抢专场（每整点轮换折扣商品 + 实时倒计时）</b><br/><br/>
      <img src="docs/screenshots/flash-sale.png" alt="今日必抢专场" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>多维商品筛选搜索页（品牌 / 属性联动 + 动态排序分页）</b><br/><br/>
      <img src="docs/screenshots/product-search.png" alt="商品筛选搜索页" />
    </td>
    <td width="50%" align="center">
      <b>商品详情页（放大镜 + 多版本阶梯价 + 收藏与真实评价）</b><br/><br/>
      <img src="docs/screenshots/product-detail.png" alt="商品详情页" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>账号购物车（多规格独立共存 + 共享库存余量校验）</b><br/><br/>
      <img src="docs/screenshots/shopping-cart.png" alt="购物车页面" />
    </td>
    <td width="50%" align="center">
      <b>确认订单结算页（全国 34 省市级联地址 + 实付明细核算）</b><br/><br/>
      <img src="docs/screenshots/checkout-region.png" alt="确认订单结算页" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>我的订单页（按日递增单号 + 物流单号复制 + 售后/评价）</b><br/><br/>
      <img src="docs/screenshots/user-orders.png" alt="我的订单页" />
    </td>
    <td width="50%" align="center">
      <b>移动端窄屏自适应布局（多断点响应式卡片排版）</b><br/><br/>
      <img src="docs/screenshots/mobile-responsive.png" alt="移动端响应式适配" />
    </td>
  </tr>
</table>

### 2. 商家管理后台（管理员端）

<table>
  <tr>
    <td width="50%" align="center">
      <b>经营概览（待办提醒 + 时间段营收统计 + 分类与近期订单）</b><br/><br/>
      <img src="docs/screenshots/admin-dashboard.png" alt="商家后台经营概览" />
    </td>
    <td width="50%" align="center">
      <b>商品管理（新增/编辑阶梯价 + 本地传图 + 快捷补货 + 导出表格）</b><br/><br/>
      <img src="docs/screenshots/admin-products.png" alt="商家后台商品管理" />
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <b>订单管理（跨全站多维检索 + 快递运单发货 + 售后退款审核与库存自动回补）</b><br/><br/>
      <img src="docs/screenshots/admin-orders.png" width="76%" alt="商家后台订单管理" />
    </td>
  </tr>
</table>

---

## 三、核心功能概览

### 1. 商城前台（C 端）

- **全品类目录与容错楼层**：内置 **15 个一级分类、48 个三级分类、70 款预置商品**及本地白底主图；首屏轮播、家用电器与手机通讯楼层、品牌精选墙均按在售状态实时生成，后台下架商品后首页会自动同品类补位，不留死链；售罄商品统一展示「暂时缺货」角标。
- **国家补贴 + 整点必抢双引擎**：
  - **国家补贴**：一级能效家电与电脑享 15% 补贴（封顶 ¥1500）；单价 ≤ ¥6000 的手机与平板享 15% 补贴（封顶 ¥500），切换至超 ¥6000 的高配存储版本时自动取消补贴资格。
  - **今日必抢**：按整点小时确定性抽取 8 款非国补商品享 8.8–9.6 折限时优惠，前后端校时倒计时，跨整点自动轮换。
- **搜索联想与账号隔离偏好**：搜索框支持「分类 / 品牌 / 商品」三级实时联想；登录用户的搜索历史与高频意图按 `userId` 在 SQLite 独立隔离存储，动态调整推荐热词。
- **多规格详情、商品收藏与收货后评价**：
  - 支持多外观与多存储版本阶梯定价切换、放大镜预览、「立即购买」独立结算通道（自动刷新实时价格与库存，与购物车严格隔离）。
  - 支持一键**收藏商品**并在「我的收藏（`#/favorites`）」集中管理。
  - **真实购买评价防刷**：仅对该商品存在「已完成（确认收货）」订单的买家开放星级评价表单，评后自动锁定防重复刷评。
- **登录态购物车与多规格共享库存校验**：游客可自由检索浏览，点击加购/立即购买/收藏时弹出登录注册引导；登录购物车支持同商品不同规格并存，修改数量或加购时合并校验同一商品下所有规格的总件数，防止超卖。
- **账号设置与省市级联地址管理（`#/account`）**：支持用户自助**修改昵称**（自动同步历史评价署名）、**校验原密码修改登录密码**（自动下线其他设备旧会话），以及全国 **34 省/直辖市/自治区/特别行政区** 二级级联收货地址的新增、编辑、设默认与删除。
- **订单追踪与申请退货退款（`#/orders`）**：支持订单分页、复制快递单号、未发货直接取消退回库存、已发货确认收货，以及对已发货/已完成订单发起**申请售后退货退款**或撤销售后申请。

### 2. 商家管理后台（B 端 `#/admin`）

- **经营概览（`#/admin/dashboard`）**：支持按 **「全部 / 今日 / 近 7 天 / 近 30 天」** 切换查看净成交额（自动剔除已取消与已退款订单）、国补立省总额与订单分布；顶部待办栏实时提醒待发货订单、待处理售后与低库存商品。
- **商品管理（`#/admin/products`）**：支持按分类/状态/国补/低库存筛选、拖拽上传本地图片（校验 JPEG/PNG/WebP 文件头二进制魔数，限 5MB）、多规格阶梯价与默认展示规格编辑、事务快捷补货、批量上下架及导出 UTF-8 BOM 表格。
- **订单与售后管理（`#/admin/orders`）**：支持状态/时间区间/关键词组合查询与分页；录入快递公司与唯一运单号发货；对买家提交的售后申请执行 **「同意退款（SQLite 事务原子回补商品库存）」** 或 **「驳回申请（恢复原订单状态并附处理说明）」**；支持导出订单明细 CSV。
- **用户管理（`#/admin/users`）**：支持分页检索、新增用户/管理员、编辑资料与角色、重置密码、启用/禁用与删除账号；禁用、删号、改密或收回权限时立即吊销旧会话，内置防自删/防自禁及至少保留一名启用管理员保护。
- **评价管理（`#/admin/reviews`）**：支持按商品名称、买家昵称或评价内容搜索，按好/中/差评星级筛选与删除不当评价。
- **操作记录（`#/admin/audit-logs`）**：全中文记录管理员在商品、订单、售后、用户、评价模块的所有关键变更，支持展开对比「修改前 / 修改后」字段明细。

---

## 四、系统架构与业务状态流转

### 1. 前后端分层架构

```mermaid
flowchart TB
    subgraph Client["前端单页应用（Vue 3.5 + TypeScript + Vite 6 · 端口 8080）"]
        Storefront["商城前台<br/>首页 / 搜索 / 详情 / 收藏 / 购物车 / 结算 / 订单 / 账号设置"]
        AdminUI["商家后台<br/>经营概览 / 商品管理 / 订单与售后 / 用户管理 / 评价管理 / 操作记录"]
        Router["Vue Router 4<br/>路由懒加载 · requiresAuth · requiresAdmin 权限守卫"]
        Stores["Pinia 3 Setup Stores<br/>home / search / detail / cart / user / order / admin"]
    end

    subgraph Server["本地后端服务（Express 4 · 127.0.0.1:3000）"]
        PublicAPI["商城业务接口<br/>分类目录 / 搜索联想 / 阶梯计价 / 收藏 / 购物车 / 省市地址 / 订单售后 / 个人设置"]
        AdminAPI["商家管理接口（requireAdmin）<br/>时间段统计 / 商品与传图 / 发货与退款审核 / 用户 / 评价管理 / CSV 导出 / 操作记录"]
        CoreEngine["核心规则与安全层<br/>国补 15% 引擎 · 整点必抢 · scrypt 加盐哈希 · 图片魔数检测 · 单调序列号生成"]
    end

    subgraph Persistence["本地持久化层"]
        SQLite[("Node.js 原生 node:sqlite<br/>server/data/mall.db<br/>WAL 模式 · BEGIN IMMEDIATE 原子事务")]
        StaticImg["商品静态图库<br/>server/static/products/"]
    end

    Storefront & AdminUI --> Router --> Stores
    Stores -->|"/api 开发代理"| PublicAPI & AdminAPI
    PublicAPI & AdminAPI --> CoreEngine --> SQLite
    AdminAPI -->|"图片魔数校验通过后落盘"| StaticImg
```

### 2. 订单、库存与售后状态机

```mermaid
stateDiagram-v2
    [*] --> paid: 提交订单（BEGIN IMMEDIATE 原子扣库存 + 生成当日顺序单号）
    paid --> cancelled: 买家或商家取消订单（原子回补库存）
    paid --> shipped: 商家录入快递公司与唯一运单号发货
    shipped --> completed: 买家确认收货（解锁该商品真实评价资格）
    shipped --> refund_pending: 买家发起退货退款申请
    completed --> refund_pending: 买家发起退货退款申请
    refund_pending --> shipped: 商家驳回申请 / 买家撤销（原已发货）
    refund_pending --> completed: 商家驳回申请 / 买家撤销（原已完成）
    refund_pending --> refunded: 商家同意退款（原子回补库存 + 净成交额核减）
```

---

## 五、前后台实时联动与数据安全设计

- **密码安全存储**：全站用户与管理员密码均采用 `crypto.randomBytes(16)` 随机盐 + `crypto.scryptSync` 派生 64 字节哈希（`scrypt:<salt>:<hash>`）持久化，登录比对使用 `crypto.timingSafeEqual` 防止时序侧信道攻击，数据库与接口响应中零明文密码。
- **严格单调不重用编号**：基于 SQLite `sequences` 表在 `BEGIN IMMEDIATE` 排他写事务内统一生成：
  - **订单编号**：按自然日严格递增 `XSYYYYMMDD0001`、`XSYYYYMMDD0002`……绝不撞号或乱序；
  - **商品 / 用户 / 地址 / 购物车行编号**：全部单调递增（自定义商品自 `1001` 起），删除旧记录后新建不会复用历史 ID。
- **库存账实严格一致**：下单扣减、未发货取消回补、后台快捷补货、售后同意退款回补全部收敛在 `adjustProductStockInTx` 同一 SQLite 事务函数内执行，若任一环节异常立即全量回滚内存与磁盘状态。
- **上传安全与防乱码/防注入导出**：商品图上传直接解析文件头二进制魔数（仅放行真实 JPG / PNG / WebP），拒绝伪装后缀文件；CSV 导出遵循 RFC-4180 转义、防御 Excel 公式注入并注入 `\uFEFF` UTF-8 BOM 头，Excel 直接双击打开不乱码。

---

## 六、数据库表结构（13 张表）

运行后自动创建于 `server/data/mall.db`（已在 `.gitignore` 忽略，不随代码提交）：

| 表名 | 用途说明 | 主键与索引 |
| --- | --- | --- |
| `users` | 用户与管理员账号、`scrypt` 密码哈希、昵称、角色与启用状态 | `id PK`, `phone UNIQUE` |
| `sessions` | 登录会话令牌与 7 天过期时间（支持按用户即时吊销） | `token PK` |
| `codes` | 注册短信/图形验证码及 5 分钟有效期时间戳 | `phone PK` |
| `carts` | 登录用户专属购物车（`user:{id}`）多规格明细 | `cart_key PK` |
| `favorites` | 用户收藏夹关联记录 | `(user_id, sku_id) PK`, `(user_id, created_at DESC)` |
| `addresses` | 用户收货地址列表（省、市、详细街道、标签、默认标记） | `user_id PK` |
| `orders` | 订单主记录、价格补贴快照、物流信息与 `refund_json` 售后记录 | `order_no PK`, `(user_id, created_at DESC)`, `status` |
| `search_prefs` | 按登录账号隔离的搜索历史与高频品类意图词频 | `user_id PK` |
| `custom_products` | 商家后台新增发布的商品数据 | `id PK` |
| `product_overrides` | 对预置 70 款商品的阶梯价、库存、上下架与删除覆盖补丁 | `product_id PK` |
| `product_reviews` | 已收货买家发表的星级与文字评价 | `id AUTOINCREMENT`, `(sku_id, id DESC)` |
| `audit_logs` | 商家后台全模块操作记录与修改前后对比快照 | `id AUTOINCREMENT`, `created_at DESC`, `module` |
| `sequences` | 订单按日流水号及商品/用户/地址/购物车单调自增序列 | `seq_key PK` |

---

## 七、后端 API 接口清单

> 开发环境下前端统一请求 `/api/*`，由 `vite.config.ts` 自动转发至 `http://127.0.0.1:3000/api/*`。需登录接口通过请求头 `token` 传递会话令牌。

### 1. 商城前台接口

| 方法 | 路由 | 功能说明 | 鉴权 |
| --- | --- | --- | --- |
| `GET` | `/api/product/getBaseCategoryList` | 获取 15 大类三级商品分类树 | 公开 |
| `GET` | `/api/banners` · `/api/floor` · `/api/brands` | 首页动态轮播、容错楼层与在售品牌墙 | 公开 |
| `GET` | `/api/flash-sale` | 获取本小时「今日必抢」折扣商品与服务端校时信息 | 公开 |
| `GET` | `/api/suggest` · `/api/hot-words` | 搜索框三级实时联想与动态推荐热词 | 公开/可选 |
| `POST` | `/api/list` | 多维商品筛选、排序与分页检索 | 公开 |
| `GET` | `/api/item/:skuId` | 商品详情、阶梯价格矩阵、收藏状态与评价资格校验 | 公开/可选 |
| `POST` | `/api/item/:skuId/reviews` | 提交已收货商品的 1–5 星真实评价 | 需登录 |
| `GET / POST / DELETE` | `/api/favorites[/:skuId]` | 查询收藏夹、添加收藏、取消收藏 | 需登录 |
| `GET / POST / DELETE` | `/api/cart/*` | 查询购物车、多规格加购改量、单选/全选、单删/批删 | 需登录 |
| `GET` | `/api/regions` | 获取全国 34 省级行政区与城市级联数据 | 公开 |
| `GET / POST / PUT / DELETE` | `/api/addresses[/:id][/default]` | 收货地址列表、新增、编辑修改、设为默认、删除 | 需登录 |
| `GET / POST` | `/api/orders` | 查询个人订单列表、原子扣库存创建新订单 | 需登录 |
| `PUT` | `/api/orders/:orderNo/status` | 买家取消待发货订单（回补库存）或确认收货 | 需登录 |
| `POST` | `/api/orders/:orderNo/refund` | 买家发起退货退款申请或撤销售后申请 | 需登录 |
| `GET / POST` | `/api/user/passport/*` | 获取验证码、注册、双模式登录、获取用户信息、退出登录 | 公开/需登录 |
| `PUT` | `/api/user/profile` · `/api/user/password` | 登录用户修改个人昵称、校验原密码修改新密码 | 需登录 |
| `GET / POST / DELETE` | `/api/user/search-prefs` | 当前账号搜索历史与偏好查询、记录、清空 | 需登录 |

### 2. 商家管理后台接口（均需管理员权限）

| 方法 | 路由 | 功能说明 |
| --- | --- | --- |
| `GET` | `/api/admin/overview?range=` | 按时间范围（`all` / `today` / `7d` / `30d`）获取净成交额、待办数、分类统计与近期动态 |
| `POST` | `/api/admin/upload` | 商品图片上传（`multipart/form-data`，校验二进制魔数 ≤ 5MB） |
| `GET / POST / PUT / DELETE` | `/api/admin/products[/:id]` | 商品分页筛选、发布新商品、编辑多规格阶梯价与默认规格、删除商品 |
| `PATCH / POST` | `/api/admin/products/:id/stock` · `status` · `batch-status` | 事务快捷补货、单条上下架、批量上下架 |
| `GET` | `/api/admin/orders` | 跨全站订单多条件（状态 / 时间范围 / 关键词）分页检索 |
| `PUT` | `/api/admin/orders/:orderNo/status` | 录入快递与唯一单号发货、标记完成或取消订单退回库存 |
| `POST` | `/api/admin/orders/:orderNo/refund` | 审核买家售后申请（同意退款自动回补库存 / 驳回申请恢复状态） |
| `GET / POST / PUT / PATCH / DELETE` | `/api/admin/users[/:id][/status]` | 用户分页检索、新增账号、编辑信息/重置密码、启用/禁用并下线会话、删除账号 |
| `GET / DELETE` | `/api/admin/reviews[/:id]` | 用户真实评价分页筛选与删除不当评价 |
| `GET` | `/api/admin/export/products` · `/api/admin/export/orders` | 导出商品表格 / 订单表格（UTF-8 BOM CSV） |
| `GET` | `/api/admin/audit-logs` | 分页查询全站管理操作记录与修改前后快照 |

---

## 八、项目目录结构

```text
.
├── docs/
│   └── screenshots/              # 商城前台、移动端与商家后台实机展示图
├── public/
│   └── favicon.ico
├── server/                       # Express 4 + Node.js 原生 SQLite 后端
│   ├── data/
│   │   ├── catalog.js            # 15 大类 / 48 三级分类 / 70 款预置商品数据
│   │   ├── pricing.js            # 多规格版本阶梯定价矩阵计算
│   │   ├── promo.js              # 国家补贴 15% 与每整点必抢折扣规则
│   │   └── regions.js            # 全国 34 省/直辖市/自治区级联数据与校验
│   ├── static/products/          # 本地预置商品主图（运行时上传图已 gitignore）
│   ├── adminRoutes.js            # 商家后台路由、图片魔数检测、售后审核、评价管理与表格导出
│   ├── db.js                     # node:sqlite WAL 初始化、单调序列与 ACID 事务封装
│   ├── index.js                  # Express 服务入口、商城前台业务路由与生产静态托管
│   └── package.json              # 指定后端目录采用 CommonJS 模块规范
├── src/                          # Vue 3.5 + TypeScript 前端源码
│   ├── api/                      # Axios 请求拦截封装与接口定义
│   ├── components/               # 公共组件（Header / Footer / TypeNav / Pagination / AppSelect / ConfirmModal / InfoTip）
│   ├── composables/              # 组合式逻辑（全局登录引导弹窗 useAuthPrompt / 通知提示 useNotice）
│   ├── pages/
│   │   ├── Home/                 # 商城首页（轮播、今日必抢、为你推荐、热卖榜、楼层、品牌墙）
│   │   ├── Search/               # 多维筛选搜索结果页
│   │   ├── Detail/               # 商品详情、放大镜、多版本切换、收藏与真实评价
│   │   ├── Favorites/            # 我的收藏页
│   │   ├── ShopCart/             # 登录态多规格购物车
│   │   ├── AddCartSuccess/       # 加购成功页
│   │   ├── Checkout/             # 确认订单与省市级联地址结算页
│   │   ├── Orders/               # 我的订单、物流单号复制与申请售后页
│   │   ├── Account/              # 账号资料、修改密码与收货地址管理页
│   │   ├── Login/ & Register/    # 居中品牌头双模式登录页与注册页
│   │   ├── Admin/                # 商家管理后台（经营概览 / 商品 / 订单 / 用户 / 评价 / 操作记录）
│   │   └── NotFound/             # 404 页面
│   ├── router/                   # Vue Router 4 路由表与登录/管理员权限守卫
│   ├── stores/                   # Pinia 3 Setup Stores（7 个状态模块）
│   ├── styles/                   # 全局样式重置
│   ├── types/                    # TypeScript 类型契约（mall.ts）
│   └── utils/                    # 日期与状态格式化、Token 存储与游客本地搜索词工具
├── .gitattributes
├── .gitignore
├── index.html
├── LICENSE
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 九、常见问题排查

1. **启动后端时报 `Error: Cannot find module 'node:sqlite'`？**
   - 原因：当前终端使用的 Node.js 版本低于 `22.5.0`（例如使用了旧版 Node 16 / 18 / 20）。
   - 解决：执行 `node -v` 检查版本，安装并切换到 **Node.js v22 LTS（>=22.5.0）或 v24** 后重新运行 `npm run dev`。
2. **启动时报 `Port 8080 is already in use` 或 `EADDRINUSE: address already in use 127.0.0.1:3000`？**
   - 原因：本地已有其他程序或上一次未关闭的终端占用了 `8080`（前端）或 `3000`（后端）端口。
   - 解决：关闭之前的终端窗口，或在 Windows PowerShell 中释放对应端口后重新执行 `npm run dev`。
3. **如何清空本地测试产生的订单/账号，一键恢复干净的初始数据？**
   - 先按 `Ctrl + C` 停止 `npm run dev`，删除 `server/data/` 目录下的 `mall.db`、`mall.db-wal`、`mall.db-shm` 文件，再次运行 `npm run dev` 即可自动重建全新初始数据库。

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 协议开源。
