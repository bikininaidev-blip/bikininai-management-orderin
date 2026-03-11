
import { UserProfile, MenuItem, Order, Outlet, Company, Brand, AccessRole, Employee, Permission, Business, OptionGroup, Customer, RawMaterial, Catalog } from './types';

export const MOCK_USERS: UserProfile[] = [
  { 
    id: 'u1', 
    email: 'owner@orderin.com', 
    fullName: 'Alice Owner', 
    role: 'owner', 
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alice' 
  },
  { 
    id: 'u2', 
    email: 'manager@orderin.com', 
    fullName: 'Bob Manager', 
    role: 'manager', 
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Bob' 
  },
  { 
    id: 'u3', 
    email: 'cashier@orderin.com', 
    fullName: 'Charlie Cashier', 
    role: 'cashier', 
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Charlie' 
  },
  { 
    id: 'u4', 
    email: 'kitchen@orderin.com', 
    fullName: 'Dave Chef', 
    role: 'kitchen', 
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Dave' 
  },
  { 
    id: 'u5', 
    email: 'meshal@bikinin.ai', 
    fullName: 'Meshal', 
    role: 'owner', 
    avatarUrl: 'https://ui-avatars.com/api/?name=Meshal&background=random' 
  },
  { 
    id: 'u_demo_test', 
    email: 'test@bikinin.ai', 
    fullName: 'Demo Owner', 
    role: 'owner', 
    avatarUrl: 'https://ui-avatars.com/api/?name=Demo+Owner&background=random' 
  },
];

// --- 0. BUSINESSES (Workspace Level) ---
export const MOCK_BUSINESSES: Business[] = [
  {
    id: 'BIZ-001',
    ownerId: 'u1',
    name: 'Orderin F&B Group',
    ownerName: 'Alice Owner',
    plan: 'Enterprise',
    logo: 'https://ui-avatars.com/api/?name=Orderin+Group&background=FD7428&color=fff'
  },
  {
    id: 'BIZ-002',
    ownerId: 'u5',
    name: 'Meshal Ventures',
    ownerName: 'Meshal',
    plan: 'Premium',
    logo: 'https://ui-avatars.com/api/?name=Meshal+Ventures&background=333&color=fff'
  }
];

// --- 1. COMPANIES ---
export const MOCK_COMPANIES: Company[] = [
  { id: 'CMP-001', businessId: 'BIZ-001', code: 'KSG', name: 'PT. Kuliner Sejahtera Group', type: 'PT', npwp: '01.234.567.8-001.000', email: 'finance@kulinersejahtera.com', phone: '021-5551001', address: 'Menara Sudirman Lt. 15, Jakarta Pusat', logo: 'https://ui-avatars.com/api/?name=Kuliner+Sejahtera&background=1e40af&color=fff' },
  { id: 'CMP-002', businessId: 'BIZ-002', code: 'MMJ', name: 'CV. Maju Mundur Jaya', type: 'CV', npwp: '02.345.678.9-002.000', email: 'admin@majumundur.com', phone: '022-7788002', address: 'Jl. Riau No. 20, Bandung', logo: 'https://ui-avatars.com/api/?name=Maju+Mundur&background=047857&color=fff' },
  { id: 'CMP-003', businessId: 'BIZ-001', code: 'BIG', name: 'PT. Burger Internasional Global', type: 'PT', npwp: '03.456.789.0-003.000', email: 'corp@burgerglobal.id', phone: '031-9988003', address: 'Jl. HR Muhammad, Surabaya', logo: 'https://ui-avatars.com/api/?name=Burger+Global&background=b91c1c&color=fff' },
  { id: 'CMP-004', businessId: 'BIZ-002', code: 'ABADI', name: 'Firma Abadi Sentosa', type: 'Firma', npwp: '04.567.890.1-004.000', email: 'halo@abadisentosa.com', phone: '0274-1122334', address: 'Jl. Malioboro, Yogyakarta', logo: 'https://ui-avatars.com/api/?name=Abadi+Sentosa&background=d97706&color=fff' },
  { id: 'CMP-005', businessId: 'BIZ-001', code: 'SOLO', name: 'PT. Solusi Bisnis Retail', type: 'PT', npwp: '05.678.901.2-005.000', email: 'info@solusibisnis.com', phone: '021-8899005', address: 'Grand Indonesia, Jakarta Pusat', logo: 'https://ui-avatars.com/api/?name=Solusi+Bisnis&background=6b7280&color=fff' }
];

// --- 2. BRANDS ---
// export const MOCK_BRANDS: Brand[] = [
//   { id: 'BRD-001', companyId: 'CMP-001', code: 'KKM', name: 'Kopi Kenangan Mantan', description: 'Kopi kekinian dengan rasa masa lalu.', logo: 'https://ui-avatars.com/api/?name=Kopi+Kenangan&background=78350F&color=fff', instagram: '@kopimantan' },
//   { id: 'BRD-002', companyId: 'CMP-002', code: 'AGJ', name: 'Ayam Geprek Juara', description: 'Pedasnya nampol, harganya pas.', logo: 'https://ui-avatars.com/api/?name=Ayam+Geprek&background=ef4444&color=fff', instagram: '@ayamjuara_id' },
//   { id: 'BRD-003', companyId: 'CMP-001', code: 'BBS', name: 'Boba Sugar Sweet', description: 'Minuman boba dengan gula aren asli.', logo: 'https://ui-avatars.com/api/?name=Boba+Sugar&background=8b5cf6&color=fff', instagram: '@bobasweet' }
// ];

// --- 3. OUTLETS ---
// export const MOCK_OUTLETS: Outlet[] = [
//   { id: 'OUT-001', brandId: 'BRD-001', code: 'KKM-JKT01', name: 'KKM Grand Indonesia', address: 'West Mall Lt. 3A', phone: '0812-1111-0001', isActive: true },
//   { id: 'OUT-002', brandId: 'BRD-001', code: 'KKM-JKT02', name: 'KKM Pacific Place', address: 'SCBD Lot 3', phone: '0812-1111-0002', isActive: true },
//   { id: 'OUT-003', brandId: 'BRD-001', code: 'KKM-JKT03', name: 'KKM Kota Kasablanka', address: 'Food Society Lt. UG', phone: '0812-1111-0003', isActive: true },
//   { id: 'OUT-004', brandId: 'BRD-001', code: 'KKM-BSD01', name: 'KKM AEON Mall BSD', address: 'Ground Floor', phone: '0812-1111-0004', isActive: true },
//   { id: 'OUT-005', brandId: 'BRD-001', code: 'KKM-BDG01', name: 'KKM Paris Van Java', address: 'Resort Level', phone: '0812-1111-0005', isActive: false },
//   { id: 'OUT-006', brandId: 'BRD-001', code: 'KKM-SBY01', name: 'KKM Tunjungan Plaza', address: 'TP 3 Lt. 5', phone: '0812-1111-0006', isActive: true },
//   { id: 'OUT-007', brandId: 'BRD-002', code: 'AGJ-BDG01', name: 'AGJ Dipatiukur', address: 'Jl. Dipatiukur No. 80', phone: '0812-2222-0001', isActive: true },
//   { id: 'OUT-008', brandId: 'BRD-002', code: 'AGJ-BDG02', name: 'AGJ Buah Batu', address: 'Jl. Buah Batu No. 150', phone: '0812-2222-0002', isActive: true },
//   { id: 'OUT-009', brandId: 'BRD-002', code: 'AGJ-BDG03', name: 'AGJ Setiabudi', address: 'Jl. Setiabudi No. 45', phone: '0812-2222-0003', isActive: true },
//   { id: 'OUT-010', brandId: 'BRD-002', code: 'AGJ-JKT01', name: 'AGJ Tebet', address: 'Jl. Tebet Raya No. 90', phone: '0812-2222-0004', isActive: true },
//   { id: 'OUT-011', brandId: 'BRD-002', code: 'AGJ-JKT02', name: 'AGJ Kemang', address: 'Jl. Kemang Raya No. 10', phone: '0812-2222-0005', isActive: true },
//   { id: 'OUT-012', brandId: 'BRD-003', code: 'BBS-JKT01', name: 'Boba Sweet Central Park', address: 'Lt. LG', phone: '0812-3333-0001', isActive: true },
//   { id: 'OUT-013', brandId: 'BRD-003', code: 'BBS-JKT02', name: 'Boba Sweet Senayan City', address: 'Delicae Food Court', phone: '0812-3333-0002', isActive: true },
//   { id: 'OUT-014', brandId: 'BRD-003', code: 'BBS-TNG01', name: 'Boba Sweet Summarecon Mall Serpong', address: 'Downtown Walk', phone: '0812-3333-0003', isActive: true },
//   { id: 'OUT-015', brandId: 'BRD-003', code: 'BBS-BKS01', name: 'Boba Sweet Grand Metropolitan', address: 'Lt. 2', phone: '0812-3333-0004', isActive: false },
// ];

export const AVAILABLE_PERMISSIONS: Permission[] = [
  { code: 'POS_ACCESS', label: 'Akses Mesin Kasir', category: 'POS' },
  { code: 'POS_VOID', label: 'Void Transaksi', category: 'POS' },
  { code: 'POS_DISCOUNT', label: 'Beri Diskon Manual', category: 'POS' },
  { code: 'POS_REFUND', label: 'Refund Order', category: 'POS' },
  { code: 'POS_OPEN_DRAWER', label: 'Buka Laci Uang (No Sale)', category: 'POS' },
  { code: 'PRD_VIEW', label: 'Lihat Daftar Menu', category: 'Product' },
  { code: 'PRD_CREATE', label: 'Buat Menu Baru', category: 'Product' },
  { code: 'PRD_EDIT', label: 'Edit & Hapus Menu', category: 'Product' },
  { code: 'PRD_STOCK', label: 'Atur Stok', category: 'Product' },
  { code: 'RPT_SALES', label: 'Laporan Penjualan', category: 'Report' },
  { code: 'RPT_FINANCE', label: 'Laporan Keuangan', category: 'Report' },
  { code: 'RPT_STAFF', label: 'Laporan Absensi/Kinerja', category: 'Report' },
  { code: 'BIZ_SETTINGS', label: 'Pengaturan Outlet', category: 'Settings' },
  { code: 'BIZ_USERS', label: 'Manajemen Karyawan', category: 'Settings' },
  { code: 'BIZ_BILLING', label: 'Pembayaran Langganan', category: 'Business' },
];

export const MOCK_ROLES: AccessRole[] = [
  { id: 'ROLE-OWNER', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Super Owner', description: 'Akses penuh ke seluruh perusahaan.', scopeLevel: 'company', permissions: AVAILABLE_PERMISSIONS.map(p => p.code) },
  { id: 'ROLE-GM', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'General Manager', description: 'Mengelola operasional seluruh brand.', scopeLevel: 'company', permissions: ['POS_ACCESS', 'POS_VOID', 'POS_DISCOUNT', 'POS_REFUND', 'PRD_VIEW', 'PRD_CREATE', 'PRD_EDIT', 'RPT_SALES', 'RPT_FINANCE', 'BIZ_SETTINGS', 'BIZ_USERS'] },
  { id: 'ROLE-BM', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Brand Manager', description: 'Mengelola satu brand spesifik.', scopeLevel: 'brand', permissions: ['POS_ACCESS', 'PRD_VIEW', 'PRD_CREATE', 'PRD_EDIT', 'RPT_SALES', 'BIZ_SETTINGS'] },
  { id: 'ROLE-STORE-MGR', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Store Manager', description: 'Kepala Toko / Outlet.', scopeLevel: 'outlet', permissions: ['POS_ACCESS', 'POS_VOID', 'POS_DISCOUNT', 'PRD_STOCK', 'RPT_SALES', 'BIZ_SETTINGS'] },
  { id: 'ROLE-CASHIER', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Kasir', description: 'Staff front-end kasir.', scopeLevel: 'outlet', permissions: ['POS_ACCESS'] },
  { id: 'ROLE-KITCHEN', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Kitchen Staff', description: 'Akses KDS Dapur.', scopeLevel: 'outlet', permissions: ['KDS_VIEW'] }
];

export const MOCK_EMPLOYEES: Employee[] = [
  { id: 'EMP-001', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Budi Santoso', email: 'budi.owner@kulinersejahtera.com', roleId: 'ROLE-OWNER', isActive: true, joinedAt: '2022-01-01', avatar: 'https://ui-avatars.com/api/?name=Budi+Santoso&background=random', outletAssignments: {} },
  { id: 'EMP-002', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Siti Aminah', email: 'siti.gm@kulinersejahtera.com', roleId: 'ROLE-GM', isActive: true, joinedAt: '2022-02-15', avatar: 'https://ui-avatars.com/api/?name=Siti+Aminah&background=random', outletAssignments: {} },
  { id: 'EMP-003', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Andi Kopi', email: 'andi@kopikenangan.com', roleId: 'ROLE-BM', assignedBrandIds: ['BRD-001'], isActive: true, joinedAt: '2022-03-10', avatar: 'https://ui-avatars.com/api/?name=Andi+Kopi&background=random', outletAssignments: {} },
  { id: 'EMP-004', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Joko GI', email: 'joko@store.com', roleId: 'ROLE-STORE-MGR', pin: '123456', isActive: true, joinedAt: '2023-01-01', avatar: 'https://ui-avatars.com/api/?name=Joko+GI&background=random', outletAssignments: { 'OUT-001': { cashier: true, stock: true, void: true } } },
  { id: 'EMP-005', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Rina Cashier', email: 'rina@store.com', roleId: 'ROLE-CASHIER', pin: '111111', isActive: true, joinedAt: '2023-05-20', avatar: 'https://ui-avatars.com/api/?name=Rina+Cashier&background=random', outletAssignments: { 'OUT-001': { cashier: true, stock: false, void: false }, 'OUT-002': { cashier: true, stock: false, void: false } } }
];

export const MOCK_MENU_ITEMS: MenuItem[] = [
  { id: 'm1', category: 'Burgers', name: 'Classic Cheeseburger', price: 12.00, is_available: true, description: 'Angus beef, cheddar, lettuce, tomato' },
  { id: 'm2', category: 'Burgers', name: 'Bacon Deluxe', price: 14.50, is_available: true, description: 'Double bacon, smoked gouda, bbq sauce' },
  { id: 'm3', category: 'Burgers', name: 'Mushroom Swiss', price: 13.50, is_available: true },
  { id: 'm4', category: 'Burgers', name: 'Spicy Jalapeno', price: 13.00, is_available: true },
  { id: 'm5', category: 'Drinks', name: 'Cola', price: 3.00, is_available: true },
  { id: 'm6', category: 'Drinks', name: 'Lemonade', price: 4.00, is_available: true },
  { id: 'm7', category: 'Drinks', name: 'Iced Tea', price: 3.50, is_available: true },
  { id: 'm8', category: 'Drinks', name: 'Craft Beer', price: 7.00, is_available: true },
  { id: 'm9', category: 'Sides', name: 'French Fries', price: 5.00, is_available: true },
  { id: 'm10', category: 'Sides', name: 'Onion Rings', price: 6.00, is_available: true },
  { id: 'm11', category: 'Sides', name: 'Side Salad', price: 4.50, is_available: true },
];

// export const MOCK_TABLES: Table[] = [
//   { id: 'T1', name: 'Table 1', status: 'available' },
//   { id: 'T2', name: 'Table 2', status: 'occupied' },
//   { id: 'T3', name: 'Table 3', status: 'available' },
//   { id: 'T4', name: 'Table 4', status: 'available' },
//   { id: 'T5', name: 'Table 5', status: 'available' },
//   { id: 'BAR1', name: 'Bar 1', status: 'occupied' },
// ];

// export const MOCK_INITIAL_ORDERS: Order[] = [
//   { id: 'ord_1', table_id: 'T2', order_number: '1001', type: 'dine_in', status: 'cooking', payment_status: 'pending', items: [{ item_id: 'm1', name: 'Classic Cheeseburger', price: 12.00, quantity: 2 }, { item_id: 'm9', name: 'French Fries', price: 5.00, quantity: 1 }], subtotal: 29.00, tax: 2.90, total_amount: 31.90, created_at: new Date(Date.now() - 15 * 60000).toISOString(), created_by: 'u3' },
//   { id: 'ord_2', table_id: null, order_number: '1002', type: 'takeaway', status: 'new', payment_status: 'paid', items: [{ item_id: 'm2', name: 'Bacon Deluxe', price: 14.50, quantity: 1 }, { item_id: 'm5', name: 'Cola', price: 3.00, quantity: 1 }], subtotal: 17.50, tax: 1.75, total_amount: 19.25, created_at: new Date(Date.now() - 2 * 60000).toISOString(), created_by: 'u3' },
//   { id: 'ord_3', table_id: 'BAR1', order_number: '1003', type: 'dine_in', status: 'ready', payment_status: 'pending', items: [{ item_id: 'm8', name: 'Craft Beer', price: 7.00, quantity: 2 }], subtotal: 14.00, tax: 1.40, total_amount: 15.40, created_at: new Date(Date.now() - 10 * 60000).toISOString(), created_by: 'u3' }
// ];

export const INITIAL_GROUPS: OptionGroup[] = [
  { id: 'og-1', name: 'Level Pedas', type: 'single', isRequired: true, min: 1, max: 1, options: [{ id: 'opt-1', name: 'Tidak Pedas', price: 0, isAvailable: true }, { id: 'opt-2', name: 'Sedang', price: 0, isAvailable: true }, { id: 'opt-3', name: 'Pedas', price: 0, isAvailable: true }, { id: 'opt-4', name: 'Sangat Pedas', price: 0, isAvailable: true }], lastEdited: '2023-10-25T10:00:00Z', businessId: 'BIZ-001' },
  { id: 'og-2', name: 'Extra Topping', type: 'multiple', isRequired: false, min: 0, max: 5, options: [{ id: 'opt-5', name: 'Keju', price: 5000, isAvailable: true }, { id: 'opt-6', name: 'Telur', price: 4000, isAvailable: true }, { id: 'opt-7', name: 'Kornet', price: 6000, isAvailable: true }], lastEdited: '2023-10-20T14:30:00Z', businessId: 'BIZ-001' }
];

export const INITIAL_CATALOGS: Catalog[] = [
  {
    id: 'CAT-001',
    name: 'Menu Dine-In Standar',
    description: 'Harga standar',
    channels: ['POS'],
    itemCount: 10,
    isActive: true,
    businessId: 'BIZ-001',
  },
  { id: 'CAT-002', 
    name: 'Menu Online (GoFood/Grab)', 
    description: 'Harga markup 20% untuk ojol', 
    channels: ['GoFood', 'GrabFood'], 
    itemCount: 40, 
    isActive: true, 
    businessId: 'BIZ-001' },
];

// --- MOCK RAW MATERIALS ---
export const MOCK_MATERIALS: RawMaterial[] = [
  { id: 'RM-001', name: 'Beras Premium', unit: 'kg', minStock: 25, currentStock: 100, costPerUnit: 14000, category: 'Dry Food', businessId: 'BIZ-001' },
  { id: 'RM-002', name: 'Telur Ayam', unit: 'butir', minStock: 50, currentStock: 200, costPerUnit: 2000, category: 'Fresh', businessId: 'BIZ-001' },
  { id: 'RM-003', name: 'Minyak Goreng', unit: 'ml', minStock: 5000, currentStock: 20000, costPerUnit: 15, category: 'Dry Food', businessId: 'BIZ-001' },
  { id: 'RM-004', name: 'Ayam Fillet (Dada)', unit: 'gram', minStock: 2000, currentStock: 5000, costPerUnit: 55, category: 'Fresh', businessId: 'BIZ-001' },
  { id: 'RM-005', name: 'Biji Kopi Robusta', unit: 'gram', minStock: 1000, currentStock: 3500, costPerUnit: 180, category: 'Beverage', businessId: 'BIZ-001' },
  { id: 'RM-006', name: 'Gula Aren Cair', unit: 'ml', minStock: 1000, currentStock: 5000, costPerUnit: 35, category: 'Beverage', businessId: 'BIZ-001' },
  { id: 'RM-007', name: 'Susu UHT Full Cream', unit: 'ml', minStock: 2000, currentStock: 12000, costPerUnit: 18, category: 'Beverage', businessId: 'BIZ-001' },
  { id: 'RM-008', name: 'Teh Tubruk Wangi', unit: 'gram', minStock: 500, currentStock: 2000, costPerUnit: 40, category: 'Beverage', businessId: 'BIZ-001' },
  { id: 'RM-009', name: 'Gula Pasir', unit: 'gram', minStock: 2000, currentStock: 10000, costPerUnit: 16, category: 'Dry Food', businessId: 'BIZ-001' },
  { id: 'RM-010', name: 'Mie Telur Kering', unit: 'gram', minStock: 2000, currentStock: 8000, costPerUnit: 25, category: 'Dry Food', businessId: 'BIZ-001' },
  { id: 'RM-011', name: 'Seafood Mix (Udang/Cumi)', unit: 'gram', minStock: 1000, currentStock: 3000, costPerUnit: 85, category: 'Frozen', businessId: 'BIZ-001' },
  { id: 'RM-012', name: 'Pisang Raja', unit: 'pcs', minStock: 20, currentStock: 45, costPerUnit: 2500, category: 'Fresh', businessId: 'BIZ-001' },
  { id: 'RM-013', name: 'Keju Cheddar', unit: 'gram', minStock: 500, currentStock: 2000, costPerUnit: 120, category: 'Dairy', businessId: 'BIZ-001' },
  { id: 'RM-014', name: 'Susu Kental Manis', unit: 'ml', minStock: 1000, currentStock: 4000, costPerUnit: 25, category: 'Dairy', businessId: 'BIZ-001' },
];

// --- MOCK CUSTOMERS ---
export const MOCK_CUSTOMERS: Customer[] = [
  { id: 'CUST-001', businessId: 'BIZ-001', name: 'Andi Saputra', phone: '081234567890', email: 'andi.saputra@gmail.com', totalOrders: 45, totalSpend: 2450000, firstVisit: '2023-01-15', lastVisit: '2023-10-25', memberTier: 'Silver', history: [] },
  { id: 'CUST-002', businessId: 'BIZ-001', name: 'Budi Santoso', phone: '081398765432', email: 'budi.santoso@yahoo.com', totalOrders: 5, totalSpend: 120000, firstVisit: '2023-05-10', lastVisit: '2023-10-20', memberTier: 'Bronze', history: [] },
  { id: 'CUST-003', businessId: 'BIZ-001', name: 'Citra Kirana', phone: '08111222333', email: 'citra.k@outlook.com', totalOrders: 82, totalSpend: 6500000, firstVisit: '2022-11-05', lastVisit: '2023-10-26', memberTier: 'Gold', history: [] },
  { id: 'CUST-004', businessId: 'BIZ-001', name: 'Dewi Lestari', phone: '081555666777', email: '', totalOrders: 1, totalSpend: 35000, firstVisit: '2023-09-15', lastVisit: '2023-09-15', memberTier: 'Bronze', history: [] },
  { id: 'CUST-005', businessId: 'BIZ-001', name: 'Eko Prasetyo', phone: '085712341234', email: 'eko.p@gmail.com', totalOrders: 28, totalSpend: 1850000, firstVisit: '2023-02-20', lastVisit: '2023-10-10', memberTier: 'Silver', history: [] },
];
