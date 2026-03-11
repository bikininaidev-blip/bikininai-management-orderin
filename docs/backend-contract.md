
# Backend API Contract

This document defines the interface between the Orderin POS Frontend and the Backend API. It is derived from the `resourcesConfig` in `services/api.ts`.

## 1. General Standards

*   **Base URL**: `/api`
*   **Content-Type**: `application/json`
*   **Authentication**:
    *   Header: `Authorization: Bearer <JWT_TOKEN>`
    *   Backend **MUST** extract `business_id` from the JWT claims to enforce tenant isolation.
    *   Do **not** trust `businessId` sent in the request body for security critical scopes.

## 2. Response Format

### Success
HTTP 200/201
```json
{
  "data": { ... } | [ ... ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5
  } // meta is optional for single resource
}
```

### Error
HTTP 4xx/5xx
```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND", // string code
    "message": "Item with ID 123 not found.", // readable message
    "details": null // optional validation errors object
  }
}
```

## 3. Standard Resource Endpoints

Every resource defined in the **Resource Catalog** must implement these 6 endpoints.

### 3.1 List / Search
`GET /api/{collection}`

**Standard Query Parameters:**
The backend **MUST** parse these standardized query parameters:

*   `page`: (int) Page number, default `1`.
*   `limit`: (int) Items per page, default `10`. (Replaces `pageSize`)
*   `q`: (string) Search keyword (generic search across default fields).
*   `sort`: (string) Format `field:asc` or `field:desc`. Example: `createdAt:desc`.
*   `[filter_field]`: (any) Direct field filtering. Example: `companyId=123`, `roleId=...`.

**Example Request:**
`GET /api/products?page=1&limit=20&q=burger&sort=price:asc&category=food`

**Response:**
```json
{
  "data": [ ... ],
  "meta": { 
    "page": 1, 
    "limit": 20, 
    "total": 100, 
    "totalPages": 5 
  }
}
```

### 3.2 Get One
`GET /api/{collection}/{id}`

**Response:**
```json
{
  "data": { "id": "...", ... }
}
```

### 3.3 Create
`POST /api/{collection}`

**Body:**
```json
{ "name": "New Item", ... }
```
*Note: Backend should inject `businessId` from token.*

**Response:**
```json
{
  "data": { "id": "new-id", ... }
}
```

### 3.4 Update (Partial)
`PATCH /api/{collection}/{id}`

**Body:**
```json
{ "name": "Updated Name" }
```

**Response:**
```json
{
  "data": { "id": "...", "name": "Updated Name", ... }
}
```

### 3.5 Delete
`DELETE /api/{collection}/{id}`

**Response:**
```json
{
  "data": true
}
```

### 3.6 Bulk Delete (Generic Architecture)
`POST /api/{collection}/bulk-delete`

**Architecture Note:**
Backend **SHOULD** implement this as a **Generic Handler** (e.g., a middleware or a shared controller method) applicable to all collections, rather than implementing it individually for each resource.

**Logic:**
1.  **Validate**: Ensure `ids` is an array of strings.
2.  **Auth**: Extract `business_id` from JWT Token.
3.  **Execute**: `DELETE FROM {table_name} WHERE id IN (:ids) AND business_id = :token_business_id`
4.  **Response**: Return success even if some IDs were not found (idempotent behavior).

**Body:**
```json
{
  "ids": ["id1", "id2", "id3"]
}
```

**Response:**
```json
{
  "data": true
}
```

## 4. Resource Catalog

Backend MUST implement routes for the following collections (mapped from Frontend `resourcesConfig`):

| Resource Key | URL Path | Description |
| :--- | :--- | :--- |
| products | `/api/products` | Master Data Produk |
| menuItems | `/api/menu_items` | Item Menu (Variant) |
| bundles | `/api/bundles` | Paket Menu |
| categories | `/api/categories` | Kategori Produk |
| optionGroups | `/api/option_groups` | Modifier / Topping |
| catalogs | `/api/catalogs` | Buku Menu (Harga Berbeda) |
| rawMaterials | `/api/raw_materials` | Bahan Baku Inventory |
| recipes | `/api/recipes` | Resep Produk |
| channels | `/api/channels` | Channel Penjualan (POS, Grab, Gojek) |
| paymentMethods | `/api/payment_methods` | Metode Pembayaran |
| receiptSettings | `/api/receipt_settings` | Konfigurasi Struk |
| attendance | `/api/attendance` | Absensi Karyawan |
| loyaltyTiers | `/api/loyalty_tiers` | Level Member |
| loyaltyRewards | `/api/loyalty_rewards` | Reward Points |
| loyaltyCampaigns | `/api/loyalty_campaigns` | Promo Points |
| taxes | `/api/taxes` | Pajak & Service Charge |
| salesReports | `/api/sales_reports` | Data Laporan Penjualan (Read Only) |
| menuReports | `/api/menu_reports` | Data Laporan Menu (Read Only) |
| stockReports | `/api/stock_reports` | Data Laporan Stok (Read Only) |
| pnlReports | `/api/pnl_reports` | Data Laporan Laba Rugi (Read Only) |
| shiftTemplates | `/api/shift_templates` | Template Shift Kerja |
| shiftAssignments | `/api/shift_assignments` | Jadwal Shift Staff |
| businesses | `/api/businesses` | Data Tenant / Bisnis |
| companies | `/api/companies` | Entitas Perusahaan |
| tables | `/api/tables` | Layout Meja |
| sections | `/api/sections` | Area Meja |
| employees | `/api/employees` | Data Karyawan |
| customers | `/api/customers` | Data Pelanggan (CRM) |
| accessRoles | `/api/access_roles` | Role & Permissions |
| brands | `/api/brands` | Brand Restoran |
| outlets | `/api/outlets` | Outlet / Cabang |

## 5. Specialized Endpoints (RPC / Custom)

These endpoints contain business logic beyond standard CRUD.

### Orders
*   **Get Active Orders**
    *   `POST /api/rpc/get_active_orders`
    *   **Body**: `{}` (Empty)
    *   **Logic**: Fetch orders where status is `new`, `cooking`, or `ready`. Sort by time asc.
*   **Update Order Status**
    *   `POST /api/rpc/update_order_status`
    *   **Body**: `{ "order_id": "string", "status": "string" }`
    *   **Logic**: Transition state machine validation.

### Storage
*   **Upload File**
    *   `POST /api/storage/upload`
    *   **Content-Type**: `multipart/form-data`
    *   **Body**: `file` (binary), `bucket` (string), `path` (string)
    *   **Response**: `{ "data": { "url": "https://..." } }`
