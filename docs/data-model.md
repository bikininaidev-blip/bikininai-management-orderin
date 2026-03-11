
# Orderin POS - Data Model Documentation

Dokumen ini menjelaskan struktur data, relasi antar entitas, dan *constraints* penting untuk referensi implementasi database (Supabase/PostgreSQL).

## 1. Business Hierarchy (Multi-Tenant)

Struktur hierarki untuk mendukung SaaS multi-tenant.

### `businesses` (Workspaces)
Entitas root untuk satu akun tenant.
*   **PK**: `id` (string/uuid)
*   **Fields**:
    *   `ownerId` (uuid) -> Referensi ke `auth.users` atau `profiles.id`
    *   `name` (string)
    *   `plan` (enum: 'Free', 'Premium', 'Enterprise')
    *   `created_at` (timestamp)

### `companies` (Legal Entities)
Badan usaha (PT/CV) di bawah Business.
*   **PK**: `id` (string/uuid)
*   **FK**: `businessId` -> `businesses.id`
*   **Fields**:
    *   `code` (string) - **Unique Constraint** per Business
    *   `name` (string)
    *   `type` (enum: 'PT', 'CV', 'Firma', 'Perorangan')
    *   `npwp` (string, nullable)

### `brands` (Consumer Facing)
Merek dagang yang dikelola perusahaan.
*   **PK**: `id` (string/uuid)
*   **FK**:
    *   `companyId` -> `companies.id`
    *   `businessId` -> `businesses.id` (Denormalisasi untuk query optimization)
*   **Fields**:
    *   `code` (string) - **Unique Constraint** per Business
    *   `name` (string)
    *   `logo` (string/url, nullable)

### `outlets` (Physical Stores)
Lokasi fisik toko/restoran.
*   **PK**: `id` (string/uuid)
*   **FK**:
    *   `brandId` -> `brands.id`
    *   `businessId` -> `businesses.id` (Denormalisasi)
*   **Fields**:
    *   `code` (string) - **Unique Constraint** per Business
    *   `name` (string)
    *   `address` (text)
    *   `timezone` (string: 'WIB', 'WITA', 'WIT')
    *   `isActive` (boolean)

---

## 2. Product & Menu Catalog

Manajemen produk terpusat (Central Kitchen style) dengan override di level outlet (future proofing).

### `products`
*   **PK**: `id` (string/uuid)
*   **FK**: `businessId` -> `businesses.id`
*   **Fields**:
    *   `sku` (string) - **Unique Constraint** per Business
    *   `name` (string)
    *   `price` (decimal/int) - Base Price
    *   `category` (string)
    *   `subCategory` (string, nullable)
    *   `status` (enum: 'active', 'inactive')
    *   `optionGroups` (jsonb/array) -> Array of `option_groups.id`
    *   `catalogs` (jsonb/array) -> Array of Catalog IDs/Names

### `option_groups` (Modifiers)
*   **PK**: `id` (string/uuid)
*   **FK**: `businessId` -> `businesses.id`
*   **Fields**:
    *   `name` (string)
    *   `type` (enum: 'single', 'multiple', 'quantity')
    *   `min` (int)
    *   `max` (int)
    *   `options` (jsonb) -> Array of `{ id, name, price, isAvailable }`

### `bundles` (Paket)
*   **PK**: `id` (string/uuid)
*   **FK**: `businessId` -> `businesses.id`
*   **Fields**:
    *   `name` (string)
    *   `price` (decimal/int)
    *   `items` (jsonb) -> Array of `{ sku, quantity }`

---

## 3. Operations & POS Transaction

### `orders`
*   **PK**: `id` (string/uuid)
*   **FK**:
    *   `outletId` -> `outlets.id` (**Partition Key candidate**)
    *   `businessId` -> `businesses.id`
    *   `tableId` -> `tables.id` (nullable)
    *   `createdBy` -> `employees.id` (nullable if self-service)
*   **Fields**:
    *   `orderNumber` (string) - Sequential per outlet/day
    *   `type` (enum: 'dine_in', 'takeaway', 'delivery')
    *   `status` (enum: 'new', 'cooking', 'ready', 'served', 'completed', 'cancelled')
    *   `paymentStatus` (enum: 'pending', 'paid', 'refunded')
    *   `items` (jsonb) - **Snapshot** data produk saat order dibuat (mencegah perubahan harga historis)
    *   `subtotal` (decimal)
    *   `tax` (decimal)
    *   `serviceCharge` (decimal)
    *   `totalAmount` (decimal)
    *   `created_at` (timestamp)

### `tables` & `sections`
*   **PK**: `id` (string/uuid)
*   **FK**: `outletId` -> `outlets.id`
*   **Fields**:
    *   `name` (string)
    *   `capacity` (int)
    *   `x`, `y`, `w`, `h` (int) - Koordinat layout

---

## 4. Users, Roles & Access Control

### `employees`
Akun staff untuk login POS/Backoffice.
*   **PK**: `id` (string/uuid)
*   **FK**:
    *   `businessId` -> `businesses.id`
    *   `roleId` -> `access_roles.id`
*   **Fields**:
    *   `name` (string)
    *   `email` (string, unique per Business)
    *   `pin` (string, 6 digits) - Encrypted/Hashed ideally
    *   `outletAssignments` (jsonb) - Mapping hak akses per outlet.
        *   Format: `{ "OUT-001": { "cashier": true, "void": false }, ... }`

### `access_roles`
Definisi role global/custom.
*   **PK**: `id` (string/uuid)
*   **FK**: `businessId` -> `businesses.id`
*   **Fields**:
    *   `name` (string)
    *   `scopeLevel` (enum: 'company', 'brand', 'outlet')
    *   `permissions` (text[]) -> List kode permission (e.g. `['POS_ACCESS', 'RPT_VIEW']`)

---

## 5. Inventory (Basic)

### `raw_materials`
*   **PK**: `id` (string/uuid)
*   **FK**: `businessId` -> `businesses.id`
*   **Fields**:
    *   `name` (string)
    *   `unit` (string)
    *   `costPerUnit` (decimal) - Average Cost

### `recipes`
*   **PK**: `id` (string/uuid)
*   **FK**: `productId` -> `products.id`
*   **Fields**:
    *   `ingredients` (jsonb) -> Array of `{ materialId, amount }`

### `stock_mutations` (Ledger)
*   **PK**: `id` (string/uuid)
*   **FK**: 
    *   `materialId` -> `raw_materials.id`
    *   `outletId` -> `outlets.id`
*   **Fields**:
    *   `type` (enum: 'in', 'out', 'adjustment', 'sale')
    *   `qty` (decimal)
    *   `referenceId` (string) -> Order ID atau PO ID
    *   `balanceAfter` (decimal)
