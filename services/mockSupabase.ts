
// mockSupabase.ts
import { AIUsageLog } from '../types';

// --- Internal Memory Database ---
// This mimics the Supabase table structure
const db: Record<string, any[]> = {
  businesses: [
    {
      id: 'BIZ-001',
      ownerId: 'u1',
      name: 'Orderin F&B Group',
      ownerName: 'Alice Owner',
      plan: 'Enterprise',
      logo: 'https://ui-avatars.com/api/?name=Orderin+Group&background=FD7428&color=fff',
    },
    {
      id: 'BIZ-002',
      ownerId: 'u5',
      name: 'Meshal Ventures',
      ownerName: 'Meshal',
      plan: 'Premium',
      logo: 'https://ui-avatars.com/api/?name=Meshal+Ventures&background=333&color=fff',
    },
  ],

  companies: [
    {
      id: 'CMP-001',
      businessId: 'BIZ-001',
      code: 'KSG',
      name: 'PT. Kuliner Sejahtera Group',
      type: 'PT',
      npwp: '01.234.567.8-001.000',
      email: 'finance@kulinersejahtera.com',
      phone: '021-5551001',
      address: 'Menara Sudirman Lt. 15, Jakarta Pusat',
      logo: 'https://ui-avatars.com/api/?name=Kuliner+Sejahtera&background=1e40af&color=fff',
    },
    {
      id: 'CMP-002',
      businessId: 'BIZ-002',
      code: 'MMJ',
      name: 'CV. Maju Mundur Jaya',
      type: 'CV',
      npwp: '02.345.678.9-002.000',
      email: 'admin@majumundur.com',
      phone: '022-7788002',
      address: 'Jl. Riau No. 20, Bandung',
      logo: 'https://ui-avatars.com/api/?name=Maju+Mundur&background=047857&color=fff',
    },
    {
      id: 'CMP-003',
      businessId: 'BIZ-001',
      code: 'BIG',
      name: 'PT. Burger Internasional Global',
      type: 'PT',
      npwp: '03.456.789.0-003.000',
      email: 'corp@burgerglobal.id',
      phone: '031-9988003',
      address: 'Jl. HR Muhammad, Surabaya',
      logo: 'https://ui-avatars.com/api/?name=Burger+Global&background=b91c1c&color=fff',
    },
    {
      id: 'CMP-004',
      businessId: 'BIZ-002',
      code: 'ABADI',
      name: 'Firma Abadi Sentosa',
      type: 'Firma',
      npwp: '04.567.890.1-004.000',
      email: 'halo@abadisentosa.com',
      phone: '0274-1122334',
      address: 'Jl. Malioboro, Yogyakarta',
      logo: 'https://ui-avatars.com/api/?name=Abadi+Sentosa&background=d97706&color=fff',
    },
    {
      id: 'CMP-005',
      businessId: 'BIZ-001',
      code: 'SOLO',
      name: 'PT. Solusi Bisnis Retail',
      type: 'PT',
      npwp: '05.678.901.2-005.000',
      email: 'info@solusibisnis.com',
      phone: '021-8899005',
      address: 'Grand Indonesia, Jakarta Pusat',
      logo: 'https://ui-avatars.com/api/?name=Solusi+Bisnis&background=6b7280&color=fff',
    },
  ],

  brands: [
    {
      id: 'BRD-001',
      businessId: 'BIZ-001',
      code: 'KKM',
      name: 'Kopi Kenangan Mantan',
      description: 'Kopi kekinian dengan rasa masa lalu.',
      logo: 'https://ui-avatars.com/api/?name=Kopi+Kenangan&background=78350F&color=fff',
      instagram: '@kopimantan',
    },
    {
      id: 'BRD-002',
      businessId: 'BIZ-002',
      code: 'AGJ',
      name: 'Ayam Geprek Juara',
      description: 'Pedasnya nampol, harganya pas.',
      logo: 'https://ui-avatars.com/api/?name=Ayam+Geprek&background=ef4444&color=fff',
      instagram: '@ayamjuara_id',
    },
    {
      id: 'BRD-003',
      businessId: 'BIZ-001',
      code: 'BBS',
      name: 'Boba Sugar Sweet',
      description: 'Minuman boba dengan gula aren asli.',
      logo: 'https://ui-avatars.com/api/?name=Boba+Sugar&background=8b5cf6&color=fff',
      instagram: '@bobasweet',
    },
  ],

  outlets: [
    { id: 'OUT-001', brandId: 'BRD-001', companyId: 'CMP-001', code: 'KKM-JKT01', name: 'KKM Grand Indonesia', address: 'West Mall Lt. 3A', phone: '0812-1111-0001', isActive: true, businessId: 'BIZ-001', zipCode: '10210',timezone: 'WIB', latitude: null,  longitude: null, region: '', schedule: [] },
    { id: 'OUT-002', brandId: 'BRD-001', companyId: 'CMP-001', code: 'KKM-JKT02', name: 'KKM Pacific Place', address: 'SCBD Lot 3', phone: '0812-1111-0002', isActive: true , businessId: 'BIZ-001',zipCode: '10210',timezone: 'WIB',  latitude: null,  longitude: null, region: '', schedule: []},
    { id: 'OUT-003', brandId: 'BRD-001', companyId: 'CMP-002', code: 'KKM-JKT03', name: 'KKM Kota Kasablanka', address: 'Food Society Lt. UG', phone: '0812-1111-0003', isActive: true , businessId: 'BIZ-001',zipCode: '10210',timezone: 'WIB', latitude: null,  longitude: null , region: '',schedule: []},
    { id: 'OUT-004', brandId: 'BRD-001', companyId: 'CMP-002', code: 'KKM-BSD01', name: 'KKM AEON Mall BSD', address: 'Ground Floor', phone: '0812-1111-0004', isActive: true, businessId: 'BIZ-001', zipCode: '10210',timezone: 'WIB', latitude: null,  longitude: null , region: '',schedule: []},
    { id: 'OUT-005', brandId: 'BRD-001', companyId: 'CMP-002', code: 'KKM-BDG01', name: 'KKM Paris Van Java', address: 'Resort Level', phone: '0812-1111-0005', isActive: false, businessId: 'BIZ-001', zipCode: '10210',timezone: 'WIB', latitude: null,  longitude: null , region: '',schedule: []},
    { id: 'OUT-006', brandId: 'BRD-001', companyId: 'CMP-003', code: 'KKM-SBY01', name: 'KKM Tunjungan Plaza', address: 'TP 3 Lt. 5', phone: '0812-1111-0006', isActive: true, businessId: 'BIZ-001', zipCode: '10210',timezone: 'WIB', latitude: null,  longitude: null , region: '',schedule: []},
    { id: 'OUT-007', brandId: 'BRD-002', companyId: 'CMP-003', code: 'AGJ-BDG01', name: 'AGJ Dipatiukur', address: 'Jl. Dipatiukur No. 80', phone: '0812-2222-0001', isActive: true, businessId: 'BIZ-001', zipCode: '10210',timezone: 'WIB', latitude: null,  longitude: null , region: '',schedule: []},
    { id: 'OUT-008', brandId: 'BRD-002', companyId: 'CMP-003', code: 'AGJ-BDG02', name: 'AGJ Buah Batu', address: 'Jl. Buah Batu No. 150', phone: '0812-2222-0002', isActive: true, businessId: 'BIZ-001', zipCode: '10210',timezone: 'WIB', latitude: null,  longitude: null , region: '',schedule: []},
    { id: 'OUT-009', brandId: 'BRD-002', companyId: 'CMP-004', code: 'AGJ-BDG03', name: 'AGJ Setiabudi', address: 'Jl. Setiabudi No. 45', phone: '0812-2222-0003', isActive: true, businessId: 'BIZ-001', zipCode: '10210',timezone: 'WIB', latitude: null,  longitude: null , region: '',schedule: []},
    { id: 'OUT-010', brandId: 'BRD-002', companyId: 'CMP-004', code: 'AGJ-JKT01', name: 'AGJ Tebet', address: 'Jl. Tebet Raya No. 90', phone: '0812-2222-0004', isActive: true, businessId: 'BIZ-001', zipCode: '10210',timezone: 'WIB', latitude: null,  longitude: null , region: '',schedule: []},
    { id: 'OUT-011', brandId: 'BRD-002', companyId: 'CMP-004', code: 'AGJ-JKT02', name: 'AGJ Kemang', address: 'Jl. Kemang Raya No. 10', phone: '0812-2222-0005', isActive: true, businessId: 'BIZ-001', zipCode: '10210',timezone: 'WIB', latitude: null,  longitude: null , region: '',schedule: []},
    { id: 'OUT-012', brandId: 'BRD-003', companyId: 'CMP-005', code: 'BBS-JKT01', name: 'Boba Sweet Central Park', address: 'Lt. LG', phone: '0812-3333-0001', isActive: true, businessId: 'BIZ-001',zipCode: '10210', timezone: 'WIB', latitude: null,  longitude: null  , region: '',schedule: []},
    { id: 'OUT-013', brandId: 'BRD-003', companyId: 'CMP-005', code: 'BBS-JKT02', name: 'Boba Sweet Senayan City', address: 'Delicae Food Court', phone: '0812-3333-0002', isActive: true, businessId: 'BIZ-001',zipCode: '10210', timezone: 'WIB', latitude: null,  longitude: null , region: '', schedule: []},
    { id: 'OUT-014', brandId: 'BRD-003', companyId: 'CMP-005', code: 'BBS-TNG01', name: 'Boba Sweet Summarecon Mall Serpong', address: 'Downtown Walk', phone: '0812-3333-0003', isActive: true, businessId: 'BIZ-001',zipCode: '10210', timezone: 'WIB', latitude: null,  longitude: null  , region: '',schedule: []},
    { id: 'OUT-015', brandId: 'BRD-003', companyId: 'CMP-005', code: 'BBS-BKS01', name: 'Boba Sweet Grand Metropolitan', address: 'Lt. 2', phone: '0812-3333-0004', isActive: false, businessId: 'BIZ-001',zipCode: '10210', timezone: 'WIB', latitude: null,  longitude: null  , region: '',schedule: []},
  ],

  // canonical: products are derived from menu_items below
  products: [
    // derived from menu_items: keep explicit here to make constants.ts obsolete
    {
      id: 'm1',
      category: 'Burgers',
      name: 'Classic Cheeseburger',
      price: 45000,
      is_available: true,
      description: 'Angus beef, cheddar, lettuce, tomato',
      sku: 'SKU-M1',
      subCategory: 'General',
      status: 'active',
      businessId: 'BIZ-001',
      catalogs: ['CAT-001'],
      image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80'
    },
    {
      id: 'm2',
      category: 'Burgers',
      name: 'Bacon Deluxe',
      price: 52000,
      is_available: true,
      description: 'Double bacon, smoked gouda, bbq sauce',
      sku: 'SKU-M2',
      subCategory: 'General',
      status: 'active',
      businessId: 'BIZ-001',
      catalogs: ['CAT-001'],
      image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80'
    },
    { id: 'm3', category: 'Burgers', name: 'Mushroom Swiss', price: 13.5, is_available: true, sku: 'SKU-M3', subCategory: 'General', status: 'active', businessId: 'BIZ-001', catalogs: ['CAT-001'], image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80' },
    { id: 'm4', category: 'Burgers', name: 'Spicy Jalapeno', price: 13.0, is_available: true, sku: 'SKU-M4', subCategory: 'General', status: 'active', businessId: 'BIZ-001', catalogs: ['CAT-001'], image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80' },
    { id: 'm5', category: 'Drinks', name: 'Cola', price: 3.0, is_available: true, sku: 'SKU-M5', subCategory: 'General', status: 'active', businessId: 'BIZ-001', catalogs: ['CAT-001'], image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80' },
    { id: 'm6', category: 'Drinks', name: 'Lemonade', price: 4.0, is_available: true, sku: 'SKU-M6', subCategory: 'General', status: 'active', businessId: 'BIZ-001', catalogs: ['CAT-001'], image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80' },
    { id: 'm7', category: 'Drinks', name: 'Iced Tea', price: 3.5, is_available: true, sku: 'SKU-M7', subCategory: 'General', status: 'active', businessId: 'BIZ-001', catalogs: ['CAT-001'], image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80' },
    { id: 'm8', category: 'Drinks', name: 'Craft Beer', price: 7.0, is_available: true, sku: 'SKU-M8', subCategory: 'General', status: 'active', businessId: 'BIZ-001', catalogs: ['CAT-001'], image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80' },
    { id: 'm9', category: 'Sides', name: 'French Fries', price: 5.0, is_available: true, sku: 'SKU-M9', subCategory: 'General', status: 'active', businessId: 'BIZ-001', catalogs: ['CAT-001'], image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80' },
    { id: 'm10', category: 'Sides', name: 'Onion Rings', price: 6.0, is_available: true, sku: 'SKU-M10', subCategory: 'General', status: 'active', businessId: 'BIZ-001', catalogs: ['CAT-001'], image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80' },
    { id: 'm11', category: 'Sides', name: 'Side Salad', price: 4.5, is_available: true, sku: 'SKU-M11', subCategory: 'General', status: 'active', businessId: 'BIZ-001', catalogs: ['CAT-001'], image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80' },
  ],

  menu_items: [
    { id: 'm1', category: 'Burgers', name: 'Classic Cheeseburger', price: 12.0, is_available: true, description: 'Angus beef, cheddar, lettuce, tomato' },
    { id: 'm2', category: 'Burgers', name: 'Bacon Deluxe', price: 14.5, is_available: true, description: 'Double bacon, smoked gouda, bbq sauce' },
    { id: 'm3', category: 'Burgers', name: 'Mushroom Swiss', price: 13.5, is_available: true },
    { id: 'm4', category: 'Burgers', name: 'Spicy Jalapeno', price: 13.0, is_available: true },
    { id: 'm5', category: 'Drinks', name: 'Cola', price: 3.0, is_available: true },
    { id: 'm6', category: 'Drinks', name: 'Lemonade', price: 4.0, is_available: true },
    { id: 'm7', category: 'Drinks', name: 'Iced Tea', price: 3.5, is_available: true },
    { id: 'm8', category: 'Drinks', name: 'Craft Beer', price: 7.0, is_available: true },
    { id: 'm9', category: 'Sides', name: 'French Fries', price: 5.0, is_available: true },
    { id: 'm10', category: 'Sides', name: 'Onion Rings', price: 6.0, is_available: true },
    { id: 'm11', category: 'Sides', name: 'Side Salad', price: 4.5, is_available: true },
  ],

  bundles: [
    {
      id: 'BND-001',
      sku: 'PKT-1001', // ✅ add (any unique value)
      description: '2 burger + kentang', // ✅ optional but recommended
      name: 'Paket Hemat Berdua',
      category: 'Makanan',
      subCategory: 'Promo',
      price: 45000,
      originalPrice: 55000,
      status: 'active',
      catalogs: ['CAT-001'],
      items: [
        { name: 'Classic Cheeseburger', quantity: 2, sku: 'SKU-M1' },
        { name: 'French Fries', quantity: 1, sku: 'SKU-M9' }
      ],
      image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80',
      businessId: 'BIZ-001'
    }
  ],


  categories: [
    {
      id: 'cat-1',
      name: 'Makanan',
      code: 'FOOD',
      subCategories: [
        { id: 'sub-1', name: 'Promo' },
        { id: 'sub-2', name: 'Paket' },
        { id: 'sub-3', name: 'Signature' }
      ],
      businessId: 'BIZ-001'
    },
  ],


  option_groups: [
    {
      id: 'og-1',
      name: 'Level Pedas',
      type: 'single',
      isRequired: true,
      min: 1,
      max: 1,
      options: [
        { id: 'opt-1', name: 'Tidak Pedas', price: 0, isAvailable: true },
        { id: 'opt-2', name: 'Sedang', price: 0, isAvailable: true },
        { id: 'opt-3', name: 'Pedas', price: 0, isAvailable: true },
        { id: 'opt-4', name: 'Sangat Pedas', price: 0, isAvailable: true },
      ],
      lastEdited: '2023-10-25T10:00:00Z',
      businessId: 'BIZ-001',
    },
    {
      id: 'og-2',
      name: 'Extra Topping',
      type: 'multiple',
      isRequired: false,
      min: 0,
      max: 5,
      options: [
        { id: 'opt-5', name: 'Keju', price: 5000, isAvailable: true },
        { id: 'opt-6', name: 'Telur', price: 4000, isAvailable: true },
        { id: 'opt-7', name: 'Kornet', price: 6000, isAvailable: true },
      ],
      lastEdited: '2023-10-20T14:30:00Z',
      businessId: 'BIZ-001',
    },
  ],

  catalogs: [
    {
      id: 'CAT-001',
      name: 'Menu Dine-In Standar',
      description: 'Harga standar',
      channels: ['POS'],
      itemCount: 10,
      isActive: true,
      isFinalPrice: false,
      businessId: 'BIZ-001',
    },
    { id: 'CAT-002', 
      name: 'Menu Online (GoFood/Grab)', 
      description: 'Harga markup 20% untuk ojol', 
      channels: ['GoFood', 'GrabFood'], 
      itemCount: 40, 
      isActive: true,
      isFinalPrice: false, 
      businessId: 'BIZ-001' },
  ],

  raw_materials: [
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
  ],

  recipes: [],

  channels: [
    { id: '1', name: 'Kasir (POS)', type: 'Offline', fee: 0, isActive: true, color: 'bg-indigo-500', isLocked: true, businessId: 'BIZ-001', outletId: 'OUT-001' },
    { id: '2', name: 'QR Table', type: 'Hybrid', fee: 0, isActive: true, color: 'bg-blue-600', businessId: 'BIZ-001', outletId: 'OUT-001' },
  ],

  channels_template: [
    { id: '1', name: 'Kasir (POS)',  type: 'Offline', fee: 0, isActive: true, color: 'bg-indigo-500', isLocked: true },
    { id: '2', name: 'QR Table', type: 'Hybrid', fee: 0, isActive: true, color: 'bg-blue-600' },
    { id: '7', name: 'QR Dinamis',  type: 'Hybrid', fee: 0, isActive: false, color: 'bg-purple-600', isComingSoon: true },
    { id: '3', name: 'Self-Service Kiosk',  type: 'Offline', fee: 0, isActive: false, color: 'bg-teal-500', isComingSoon: true },
    { id: '4', name: 'GoFood', type: 'Online', fee: 20, isActive: false, color: 'bg-green-600', isComingSoon: true },
    { id: '5', name: 'GrabFood', type: 'Online', fee: 20, isActive: false, color: 'bg-green-500', isComingSoon: true },
    { id: '6', name: 'ShopeeFood', type: 'Online', fee: 20, isActive: false, color: 'bg-orange-500', isComingSoon: true }
  ],

  pos_configs: [
    {
      id: 'POSCFG-001',
      businessId: 'BIZ-001',
      outletId: 'OUT-001',
      channelId: '1',
      orderTypes: [
        {
          id: 'ot1',
          name: 'Dine In',
          fees: { service: { enabled: true, value: 5 }, tax: { enabled: true, value: 10 }, custom: [] }
        },
        {
          id: 'ot2',
          name: 'Takeaway',
          fees: {
            service: { enabled: false, value: 0 },
            tax: { enabled: true, value: 10 },
            custom: [{ id: 'cf1', name: 'Packaging Fee', value: 2000, type: 'fixed' }]
          }
        }
      ]
    }
  ],


  payment_methods: [{ id: '1', businessId: 'BIZ-001', name: 'Tunai', type: 'Cash', mdr: 0, isActive: true }],
  xendit_bank_channel: [
    {
      channel_code: 'ID_BCA',
      channel_type: 'Bank',
      channel_name: 'Bank Central Asia (BCA)',
      country: 'Indonesia',
      currencies: 'IDR',
      min_amount: 1,
      max_amount: 999999999999,
      flight_time: '15 minutes',
      is_active: true,
    },
    {
      channel_code: 'ID_BNI',
      channel_type: 'Bank',
      channel_name: 'Bank Negara Indonesia (BNI)',
      country: 'Indonesia',
      currencies: 'IDR',
      min_amount: 1,
      max_amount: 999999999999,
      flight_time: '15 minutes',
      is_active: true,
    },
  ],
  disbursement_settings: [
    {
      id: '11111111-1111-4111-8111-111111111111',
      business_id: 'BIZ-001',
      outlet_id: 'OUT-001',
      channel_code: 'ID_BCA',
      account_number: '1234567890',
      account_holder_name: 'Orderin Demo',
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],
  disbursement_requests: [],
  disbursement_request_orders: [],
  disbursement_request_logs: [],
  disbursement_webhook_logs: [],
  disbursement_fee_rules: [],

  receipt_settings: [],
  attendance: [],
  attendance_records: [],
  loyalty_tiers: [
    { id: 't1', businessId: 'BIZ-001', name: 'Bronze', minSpend: 0, pointMultiplier: 1, color: 'bg-orange-700', description: 'Level awal untuk semua pelanggan.' },
    { id: 't2', businessId: 'BIZ-001', name: 'Silver', minSpend: 1500000, pointMultiplier: 1.2, color: 'bg-gray-400', description: 'Belanja akumulasi 1.5 Juta.' },
    { id: 't3', businessId: 'BIZ-001', name: 'Gold', minSpend: 5000000, pointMultiplier: 1.5, color: 'bg-yellow-500', description: 'VIP Member dengan poin ekstra.' },
    { id: 't4', businessId: 'BIZ-001', name: 'Platinum', minSpend: 15000000, pointMultiplier: 2, color: 'bg-slate-800', description: 'Sultan only.' },
  ],

  loyalty_rewards: [
    {
      id: 'r1',
      businessId: 'BIZ-001',
      name: 'Voucher Rp 10.000',
      type: 'flat_discount',
      value: 10000,
      pointsCost: 100,
      isActive: true,
      description: 'Potongan langsung Rp 10.000 untuk transaksi apapun.'
    },
    {
      id: 'r2',
      businessId: 'BIZ-001',
      name: 'Free Es Teh Manis',
      type: 'free_product',
      productName: 'Es Teh Manis',
      pointsCost: 50,
      isActive: true,
      description: 'Segelas es teh manis segar.'
    },
    {
      id: 'r3',
      businessId: 'BIZ-001',
      name: 'Diskon Bill 10%',
      type: 'percent_discount',
      value: 10,
      pointsCost: 200,
      isActive: true,
      description: 'Maksimal potongan Rp 50.000.'
    }
  ],

  loyalty_campaigns: [
    {
      id: 'c2',
      businessId: 'BIZ-001',
      name: 'I Love Monday',
      type: 'weekly',
      multiplier: 2,
      isActive: false,
      days: ['Sen']
    },
    {
      id: 'c3',
      businessId: 'BIZ-001',
      name: 'Afternoon Coffee',
      type: 'happy_hour',
      multiplier: 1.5,
      isActive: true,
      days: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum'],
      startTime: '14:00',
      endTime: '17:00'
    }
  ],

  taxes: [],
    sales_reports: [
    {
      id: 'SR-001',
      businessId: 'BIZ-001',
      date: '2026-02-01',
      outletId: 'OUT-001',
      outlet: 'KKM Grand Indonesia',
      transactions: 54,
      gross: 12500000,
      discount: 650000,
      service: 420000,
      tax: 1185000
    },
    {
      id: 'SR-002',
      businessId: 'BIZ-001',
      date: '2026-02-02',
      outletId: 'OUT-001',
      outlet: 'KKM Grand Indonesia',
      transactions: 61,
      gross: 14200000,
      discount: 780000,
      service: 510000,
      tax: 1320000
    },
    {
      id: 'SR-003',
      businessId: 'BIZ-001',
      date: '2026-02-01',
      outletId: 'OUT-002',
      outlet: 'KKM Pacific Place',
      transactions: 33,
      gross: 8200000,
      discount: 300000,
      service: 260000,
      tax: 765000
    }
  ],

  menu_reports: [
    {
      id: 'MR-001',
      businessId: 'BIZ-001',
      date: '2026-02-01',
      menuId: 'm1',
      sku: 'SKU-M1',
      menuName: 'Classic Cheeseburger',
      image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80',
      outletId: 'OUT-001',
      outletName: 'KKM Grand Indonesia',
      qty: 18,
      total: 810000
    },
    {
      id: 'MR-002',
      businessId: 'BIZ-001',
      date: '2026-02-02',
      menuId: 'm1',
      sku: 'SKU-M1',
      menuName: 'Classic Cheeseburger',
      image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=300&q=80',
      outletId: 'OUT-001',
      outletName: 'KKM Grand Indonesia',
      qty: 22,
      total: 990000
    },
    {
      id: 'MR-003',
      businessId: 'BIZ-001',
      date: '2026-02-01',
      menuId: 'm9',
      sku: 'SKU-M9',
      menuName: 'French Fries',
      image: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=300&q=80',
      outletId: 'OUT-002',
      outletName: 'KKM Pacific Place',
      qty: 27,
      total: 675000
    }
  ],

  stock_reports: [
    {
      id: 'ST-001',
      businessId: 'BIZ-001',
      date: '2026-02-01',
      outletId: 'OUT-001',
      outlet: 'KKM Grand Indonesia',
      item: 'Beras Premium',
      unit: 'kg',
      initial: 80,
      in: 30,
      out: 45,
      cogs: 14000
    },
    {
      id: 'ST-002',
      businessId: 'BIZ-001',
      date: '2026-02-02',
      outletId: 'OUT-001',
      outlet: 'KKM Grand Indonesia',
      item: 'Beras Premium',
      unit: 'kg',
      initial: 65,
      in: 0,
      out: 20,
      cogs: 14000
    },
    {
      id: 'ST-003',
      businessId: 'BIZ-001',
      date: '2026-02-01',
      outletId: 'OUT-002',
      outlet: 'KKM Pacific Place',
      item: 'Telur Ayam',
      unit: 'butir',
      initial: 300,
      in: 200,
      out: 260,
      cogs: 2000
    }
  ],

  pnl_reports: [
    {
      id: 'PNL-001',
      businessId: 'BIZ-001',
      date: '2026-02-01',
      outletId: 'OUT-001',
      outlet: 'KKM Grand Indonesia',
      revenue: 11000000,
      cogs: 5200000,
      expenses: 2800000
    },
    {
      id: 'PNL-002',
      businessId: 'BIZ-001',
      date: '2026-02-02',
      outletId: 'OUT-001',
      outlet: 'KKM Grand Indonesia',
      revenue: 12800000,
      cogs: 6100000,
      expenses: 2950000
    },
    {
      id: 'PNL-003',
      businessId: 'BIZ-001',
      date: '2026-02-01',
      outletId: 'OUT-002',
      outlet: 'KKM Pacific Place',
      revenue: 7200000,
      cogs: 3400000,
      expenses: 2100000
    }
  ],

  shift_templates: [],
  shift_assignments: [],

  // --- replace db.tables ---
  tables: [
    {
      id: 'T1',
      businessId: 'BIZ-001',
      outletId: 'OUT-001',
      sectionId: 'SEC-001',
      name: '1',
      type: 'Square', // ✅ add
      status: 'available',
      x: 100,
      y: 100,
      w: 80,
      h: 80,
      seats: 4,
      minOrder: 0,
      catalogId: 'CAT-001',
      fees: { service: { enabled: true, value: 5 }, tax: { enabled: true, value: 10 }, custom: [] }
    },
    {
      id: 'T2',
      businessId: 'BIZ-001',
      outletId: 'OUT-001',
      sectionId: 'SEC-001',
      name: '2',
      type: 'Square', // ✅ add
      status: 'occupied',
      x: 200,
      y: 100,
      w: 80,
      h: 80,
      seats: 4,
      minOrder: 0,
      catalogId: 'CAT-001',
      fees: { service: { enabled: true, value: 5 }, tax: { enabled: true, value: 10 }, custom: [] }
    },
    {
      id: 'BAR1',
      businessId: 'BIZ-001',
      outletId: 'OUT-001',
      sectionId: 'SEC-002',
      name: 'OD-1',
      type: 'Square', // ✅ add
      status: 'occupied',
      x: 100,
      y: 200,
      w: 120,
      h: 60,
      seats: 6,
      minOrder: 0,
      catalogId: 'CAT-001',
      fees: {
        service: { enabled: true, value: 10 },
        tax: { enabled: true, value: 10 },
        custom: [{ id: 'cf1', name: 'VIP Charge', value: 50000, type: 'fixed' }]
      }
    }
  ],

  // --- replace db.sections ---
  sections: [
    { id: 'SEC-001', businessId: 'BIZ-001', outletId: 'OUT-001', name: 'Main Hall' },
    { id: 'SEC-002', businessId: 'BIZ-001', outletId: 'OUT-001', name: 'Outdoor' },
    { id: 'SEC-003', businessId: 'BIZ-001', outletId: 'OUT-002', name: 'Main Hall' }
  ],


  employees: [
    { id: 'EMP-001', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Budi Santoso', email: 'budi.owner@kulinersejahtera.com', roleId: 'ROLE-OWNER', isActive: true, joinedAt: '2022-01-01', avatar: 'https://ui-avatars.com/api/?name=Budi+Santoso&background=random', outletAssignments: {} },
    { id: 'EMP-002', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Siti Aminah', email: 'siti.gm@kulinersejahtera.com', roleId: 'ROLE-GM', isActive: true, joinedAt: '2022-02-15', avatar: 'https://ui-avatars.com/api/?name=Siti+Aminah&background=random', outletAssignments: {} },
    { id: 'EMP-003', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Andi Kopi', email: 'andi@kopikenangan.com', roleId: 'ROLE-BM', assignedBrandIds: ['BRD-001'], isActive: true, joinedAt: '2022-03-10', avatar: 'https://ui-avatars.com/api/?name=Andi+Kopi&background=random', outletAssignments: {} },
    { id: 'EMP-004', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Joko GI', email: 'joko@store.com', roleId: 'ROLE-STORE-MGR', pin: '123456', isActive: true, joinedAt: '2023-01-01', avatar: 'https://ui-avatars.com/api/?name=Joko+GI&background=random', outletAssignments: { 'OUT-001': { cashier: true, stock: true, void: true } } },
    { id: 'EMP-005', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Rina Cashier', email: 'rina@store.com', roleId: 'ROLE-CASHIER', pin: '111111', isActive: true, joinedAt: '2023-05-20', avatar: 'https://ui-avatars.com/api/?name=Rina+Cashier&background=random', outletAssignments: { 'OUT-001': { cashier: true, stock: false, void: false }, 'OUT-002': { cashier: true, stock: false, void: false } } },
  ],

  customers: [
    { id: 'CUST-001', businessId: 'BIZ-001', name: 'Andi Saputra', phone: '081234567890', email: 'andi.saputra@gmail.com', totalOrders: 45, totalSpend: 2450000, firstVisit: '2023-01-15', lastVisit: '2023-10-25', memberTier: 'Silver', history: [] },
    { id: 'CUST-002', businessId: 'BIZ-001', name: 'Budi Santoso', phone: '081398765432', email: 'budi.santoso@yahoo.com', totalOrders: 5, totalSpend: 120000, firstVisit: '2023-05-10', lastVisit: '2023-10-20', memberTier: 'Bronze', history: [] },
    { id: 'CUST-003', businessId: 'BIZ-001', name: 'Citra Kirana', phone: '08111222333', email: 'citra.k@outlook.com', totalOrders: 82, totalSpend: 6500000, firstVisit: '2022-11-05', lastVisit: '2023-10-26', memberTier: 'Gold', history: [] },
    { id: 'CUST-004', businessId: 'BIZ-001', name: 'Dewi Lestari', phone: '081555666777', email: '', totalOrders: 1, totalSpend: 35000, firstVisit: '2023-09-15', lastVisit: '2023-09-15', memberTier: 'Bronze', history: [] },
    { id: 'CUST-005', businessId: 'BIZ-001', name: 'Eko Prasetyo', phone: '085712341234', email: 'eko.p@gmail.com', totalOrders: 28, totalSpend: 1850000, firstVisit: '2023-02-20', lastVisit: '2023-10-10', memberTier: 'Silver', history: [] },
  ],

  access_roles: [
    {
      id: 'ROLE-OWNER',
      businessId: 'BIZ-001',
      companyId: 'CMP-001',
      name: 'Super Owner',
      description: 'Akses penuh ke seluruh perusahaan.',
      scopeLevel: 'company',
      permissions: [
        'POS_ACCESS',
        'POS_VOID',
        'POS_DISCOUNT',
        'POS_REFUND',
        'POS_OPEN_DRAWER',
        'PRD_VIEW',
        'PRD_CREATE',
        'PRD_EDIT',
        'PRD_STOCK',
        'RPT_SALES',
        'RPT_FINANCE',
        'RPT_STAFF',
        'BIZ_SETTINGS',
        'BIZ_USERS',
        'BIZ_BILLING',
      ],
    },
    {
      id: 'ROLE-GM',
      businessId: 'BIZ-001',
      companyId: 'CMP-001',
      name: 'General Manager',
      description: 'Mengelola operasional seluruh brand.',
      scopeLevel: 'company',
      permissions: ['POS_ACCESS', 'POS_VOID', 'POS_DISCOUNT', 'POS_REFUND', 'PRD_VIEW', 'PRD_CREATE', 'PRD_EDIT', 'RPT_SALES', 'RPT_FINANCE', 'BIZ_SETTINGS', 'BIZ_USERS'],
    },
    {
      id: 'ROLE-BM',
      businessId: 'BIZ-001',
      companyId: 'CMP-001',
      name: 'Brand Manager',
      description: 'Mengelola satu brand spesifik.',
      scopeLevel: 'brand',
      permissions: ['POS_ACCESS', 'PRD_VIEW', 'PRD_CREATE', 'PRD_EDIT', 'RPT_SALES', 'BIZ_SETTINGS'],
    },
    {
      id: 'ROLE-STORE-MGR',
      businessId: 'BIZ-001',
      companyId: 'CMP-001',
      name: 'Store Manager',
      description: 'Kepala Toko / Outlet.',
      scopeLevel: 'outlet',
      permissions: ['POS_ACCESS', 'POS_VOID', 'POS_DISCOUNT', 'PRD_STOCK', 'RPT_SALES', 'BIZ_SETTINGS'],
    },
    { id: 'ROLE-CASHIER', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Kasir', description: 'Staff front-end kasir.', scopeLevel: 'outlet', permissions: ['POS_ACCESS'] },
    { id: 'ROLE-KITCHEN', businessId: 'BIZ-001', companyId: 'CMP-001', name: 'Kitchen Staff', description: 'Akses KDS Dapur.', scopeLevel: 'outlet', permissions: ['KDS_VIEW'] },
  ],

  orders: [
    {
      id: 'ord_1',
      businessId: 'BIZ-001',
      outletId: 'OUT-001',
      table_id: 'T2',
      order_number: '1001',
      type: 'dine_in',
      status: 'cooking',
      payment_status: 'pending',
      items: [
        { item_id: 'm1', name: 'Classic Cheeseburger', price: 45000, quantity: 2 },
        { item_id: 'm9', name: 'French Fries', price: 25000, quantity: 1 }
      ],
      subtotal: 115000,
      tax: 11500,
      total_amount: 126500,
      created_at: new Date(Date.now() - 15 * 60000).toISOString(),
      created_by: 'u3'
    },
    {
      id: 'ord_2',
      businessId: 'BIZ-001',
      outletId: 'OUT-001',
      table_id: null,
      order_number: '1002',
      type: 'takeaway',
      status: 'new',
      payment_status: 'paid',
      items: [
        { item_id: 'm2', name: 'Bacon Deluxe', price: 52000, quantity: 1 },
        { item_id: 'm5', name: 'Cola', price: 18000, quantity: 1 }
      ],
      subtotal: 70000,
      tax: 7000,
      total_amount: 77000,
      created_at: new Date(Date.now() - 2 * 60000).toISOString(),
      created_by: 'u3'
    },
    {
      id: 'ord_3',
      businessId: 'BIZ-001',
      outletId: 'OUT-001',
      table_id: 'BAR1',
      order_number: '1003',
      type: 'dine_in',
      status: 'ready',
      payment_status: 'pending',
      items: [{ item_id: 'm8', name: 'Craft Beer', price: 65000, quantity: 2 }],
      subtotal: 130000,
      tax: 13000,
      total_amount: 143000,
      created_at: new Date(Date.now() - 10 * 60000).toISOString(),
      created_by: 'u3'
    }
  ],


  profiles: [
    { id: 'u1', email: 'owner@orderin.com', fullName: 'Alice Owner', role: 'owner', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alice' },
    { id: 'u2', email: 'manager@orderin.com', fullName: 'Bob Manager', role: 'manager', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Bob' },
    { id: 'u3', email: 'cashier@orderin.com', fullName: 'Charlie Cashier', role: 'cashier', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Charlie' },
    { id: 'u4', email: 'kitchen@orderin.com', fullName: 'Dave Chef', role: 'kitchen', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Dave' },
    { id: 'u5', email: 'meshal@bikinin.ai', fullName: 'Meshal', role: 'owner', avatarUrl: 'https://ui-avatars.com/api/?name=Meshal&background=random' },
    { id: 'u_demo_test', email: 'test@bikinin.ai', fullName: 'Demo Owner', role: 'owner', avatarUrl: 'https://ui-avatars.com/api/?name=Demo+Owner&background=random' },
  ],  

  loyalty_settings: [
    {
      id: 'LOYSET-BIZ-001',
      businessId: 'BIZ-001',
      isEnabled: true,
      earningRate: 10000,
      calcBasis: 'subtotal',
      excludeTaxService: true,
      excludePromos: false,
      expiryMonths: 12,
      minRedemptionPoints: 10
    }
  ],

  ai_usage: [] as AIUsageLog[],
};

// ✅ DEV INSPECTORS
// export function __getMockDb() {
//   return db;
// }

// export function __dumpMockDb(table?: string) {
//   if (!table) {
//     console.log('[mockSupabase] db:', db);
//     return;
//   }
//   console.log(`[mockSupabase] table=${table}`, db[table] || []);
// }

// export function __resetMockDb(table?: string) {
//   if (!table) {
//     for (const k of Object.keys(db)) db[k] = [];
//     console.log('[mockSupabase] reset all tables');
//     return;
//   }
//   db[table] = [];
//   console.log(`[mockSupabase] reset table=${table}`);
// }

// --- Storage Mock ---
const mockStorage = {
  from: (bucket: string) => ({
    upload: async (path: string, file: File) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return { data: { path }, error: null };
    },
    getPublicUrl: (path: string) => ({
      data: { publicUrl: URL.createObjectURL(new Blob()) }, // Dummy URL
    }),
  }),
};

// --- Database Logic Mock ---
export const mockSupabase = {
  auth: {
    signInWithPassword: async (email: string, password?: string) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      const user = db.profiles.find((u) => u.email === email);
      if (!user) return { data: null, error: { message: 'User not found' } };
      return {
        data: {
          user: { id: user.id, email: user.email, user_metadata: { full_name: user.fullName } },
          session: { access_token: 'mock_token' },
        },
        error: null,
      };
    },
    signUp: async (payload: any) => {
      return { data: { user: { id: `u${Date.now()}`, email: payload.email }, session: null }, error: null };
    },
    signOut: async () => ({ error: null }),
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
  },

  storage: mockStorage,

  from: (table: string) => {
    if (!db[table]) db[table] = [];

    return {
      select: () => ({
        eq: (col: string, val: any) => ({
          maybeSingle: async () => ({ data: db[table].find((i) => i[col] === val) || null, error: null }),
          async then(resolve: any) {
            resolve({ data: db[table].filter((i) => i[col] === val), error: null });
          },
        }),
        async then(resolve: any) {
          await new Promise((r) => setTimeout(r, 200));
          resolve({ data: [...db[table]], error: null });
        },
      }),

      insert: async (payload: any) => {
        const rows = Array.isArray(payload) ? payload : [payload];
        const newItems = rows.map((r) => ({
          id: r.id || `${table.substring(0, 3).toUpperCase()}-${Math.random().toString(36).substr(2, 9)}`,
          created_at: new Date().toISOString(),
          ...r,
        }));
        db[table] = [...newItems, ...db[table]];
        return { data: newItems, error: null };
      },

      update: (updates: any) => ({
        eq: async (col: string, val: any) => {
          db[table] = db[table].map((item) => (item[col] === val ? { ...item, ...updates } : item));
          return { data: db[table].find((i) => i[col] === val), error: null };
        },
      }),

      delete: () => ({
        eq: async (col: string, val: any) => {
          db[table] = db[table].filter((item) => item[col] !== val);
          return { error: null };
        },
        in: async (col: string, vals: any[]) => {
          db[table] = db[table].filter((item) => !vals.includes(item[col]));
          return { error: null };
        },
      }),
    };
  },

  rpc: async (functionName: string, params: any) => {
    if (functionName === 'get_active_orders') {
      const active = db.orders.filter((o) => ['new', 'cooking', 'ready'].includes(o.status));
      return { data: active, error: null };
    }
    if (functionName === 'update_order_status') {
      const { order_id, status } = params;
      const order = db.orders.find((o) => o.id === order_id);
      if (order) order.status = status;
      return { data: order, error: null };
    }
    return { data: null, error: 'Function not found' };
  },
};
