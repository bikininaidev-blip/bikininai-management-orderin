
# API Endpoint Checklist

Dokumen ini dibuat otomatis berdasarkan konfigurasi `services/api.ts`. Backend developer dapat menggunakan ini sebagai acuan implementasi endpoint RESTful dan RPC.

## 1. Standard Resources (CRUD)

Pattern URL dasar: `/api/{collection}`

**Query Standard:**
Backend harus mendukung query parameters berikut:
*   `q`: Search query string
*   `page`: Page number (default 1)
*   `pageSize`: Items per page (default 10)
*   `sort`: Sorting string (format: `field:direction`, e.g., `createdAt:desc`)
*   `[filter_field]`: Filtering by specific fields (e.g., `companyId=...`, `roleId=...`)

| Resource Key | Collection / Table | Endpoints Required | Status |
| :--- | :--- | :--- | :--- |
| `products` | `products` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `menuItems` | `menu_items` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `bundles` | `bundles` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `categories` | `categories` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `optionGroups` | `option_groups` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `catalogs` | `catalogs` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `rawMaterials` | `raw_materials` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `recipes` | `recipes` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `channels` | `channels` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `paymentMethods` | `payment_methods` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `xenditBankChannels` | `xendit_bank_channel` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `disbursementSettings` | `disbursement_settings` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `disbursementRequests` | `disbursement_requests` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `disbursementRequestOrders` | `disbursement_request_orders` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `disbursementRequestLogs` | `disbursement_request_logs` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `disbursementWebhookLogs` | `disbursement_webhook_logs` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `disbursementFeeRules` | `disbursement_fee_rules` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `receiptSettings` | `receipt_settings` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `attendance` | `attendance` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `loyaltyTiers` | `loyalty_tiers` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `loyaltyRewards` | `loyalty_rewards` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `loyaltyCampaigns` | `loyalty_campaigns` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `taxes` | `taxes` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `salesReports` | `sales_reports` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `menuReports` | `menu_reports` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `stockReports` | `stock_reports` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `pnlReports` | `pnl_reports` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `shiftTemplates` | `shift_templates` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `shiftAssignments` | `shift_assignments` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `businesses` | `businesses` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `companies` | `companies` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `tables` | `tables` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `sections` | `sections` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `employees` | `employees` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `customers` | `customers` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `accessRoles` | `access_roles` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `brands` | `brands` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |
| `outlets` | `outlets` | GET (List), GET (ID), POST, PATCH, DELETE, BULK-DELETE | ⬜ |

### Spesifikasi Endpoint Standar

Semua endpoint standar harus mendukung:
1.  **Authentication**: Bearer Token (JWT).
2.  **Scope Filtering**: Backend otomatis filter berdasarkan `business_id` dari claims token user.
3.  **Standard Response**:
    ```json
    {
      "data": [], // Array untuk List, Object untuk Single Item
      "meta": {   // Optional untuk List
        "page": 1,
        "limit": 10,
        "total": 100
      }
    }
    ```

**Daftar Endpoint:**

*   `GET /api/{collection}`
    *   Query Params: `?page=1&pageSize=10&q=search&sort=createdAt:desc&companyId=...`
*   `GET /api/{collection}/{id}`
*   `POST /api/{collection}`
    *   Body: JSON Object
*   `PATCH /api/{collection}/{id}`
    *   Body: JSON Object (Partial)
*   `DELETE /api/{collection}/{id}`
*   `POST /api/{collection}/bulk-delete`
    *   Body: `{ "ids": ["id1", "id2"] }`

---

## 2. Custom RPC & Special Endpoints

Endpoint ini memiliki logika khusus di luar CRUD standar.

| Group | Method | Endpoint | Description | Payload / Params | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Orders** | POST | `/api/rpc/get_active_orders` | Mengambil order aktif (New, Cooking, Ready) untuk KDS/POS | `{}` | ⬜ |
| **Orders** | POST | `/api/rpc/update_order_status` | Update status order workflow | `{ "order_id": "...", "status": "..." }` | ⬜ |
| **Storage** | POST | `/api/storage/upload` | Upload file (gambar menu, logo) | FormData: `file`, `bucket`, `path` | ⬜ |

---

## 3. Catatan Implementasi

1.  **Mock vs Real**:
    *   Frontend saat ini menggunakan `VITE_API_MODE`.
    *   Jika `VITE_API_MODE=mock`, FE menggunakan `mockSupabase`.
    *   Jika `VITE_API_MODE=http`, FE memanggil endpoint di atas.

2.  **Relasi Data**:
    *   Untuk endpoint `brands` dan `outlets`, Frontend mengirim filter relasi di query string (misal: `companyId` saat mengambil brands). Backend harus mendukung filtering standard query params.

3.  **Bulk Delete**:
    *   Frontend menggunakan `deleteMany` yang mengirim request ke `/bulk-delete`. Pastikan endpoint ini tersedia untuk semua resource yang mendukung penghapusan massal.
