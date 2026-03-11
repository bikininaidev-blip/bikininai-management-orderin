// src/types.ts
export type Role = 'owner' | 'manager' | 'cashier' | 'kitchen';

export type AppView =
  | 'dashboard'
  | 'pos'
  | 'orders'
  | 'kds'
  | 'payments'
  | 'reports'
  | 'inventory'
  | 'menu'
  | 'customers'
  | 'loyalty'
  | 'users'
  | 'settings';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  avatarUrl?: string;
}

// --- Access Control Types ---
export type ScopeLevel = 'company' | 'brand' | 'outlet';

export interface Permission {
  code: string;
  label: string;
  category: 'POS' | 'Product' | 'Report' | 'Settings' | 'Business';
}

export interface AccessRole {
  id: string;
  businessId: string;
  companyId?: string;
  name: string;
  description?: string;
  scopeLevel: ScopeLevel;
  permissions: string[];
}

export interface OutletPermission {
  cashier: boolean;
  stock: boolean;
  void: boolean;
}

export interface Employee {
  id: string;
  businessId: string;
  companyId?: string;
  name: string;
  email: string;
  phone?: string;
  pin?: string;
  roleId: string;
  assignedBrandIds?: string[];
  outletAssignments: Record<string, OutletPermission>;
  isActive: boolean;
  avatar?: string;
  joinedAt: string;
}

// --- Domain Types ---
export type OrderStatus = 'new' | 'cooking' | 'ready' | 'completed' | 'cancelled';
export type OrderType = 'dine_in' | 'takeaway';
export type PaymentStatus = 'pending' | 'paid' | 'refunded';

export interface MenuItem {
  id: string;
  category: string;
  name: string;
  price: number;
  description?: string;
  image_url?: string;
  is_available: boolean;
}

export interface OrderItem {
  item_id: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
}

export interface Order {
  id: string;

  businessId: string;   // ✅ add
  outletId: string;     // ✅ add

  table_id?: string;
  order_number: string;
  type: OrderType;
  status: OrderStatus;
  payment_status: PaymentStatus;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total_amount: number;
  created_at: string;
  created_by: string;
}


// --- Business Hierarchy Types ---
export interface Business {
  id: string;
  ownerId: string;
  name: string;
  ownerName: string;
  plan: 'Free' | 'Essential' | 'Premium' | 'Enterprise';
  logo?: string;
}

export interface Company {
  id: string;
  businessId: string;
  code: string;
  name: string;
  type: 'PT' | 'CV' | 'Firma' | 'Perorangan' | 'Lainnya';
  npwp?: string;
  email?: string;
  phone?: string;
  address?: string;
  logo?: string;
  website?: string;
}

export interface Brand {
  id: string;
  businessId?: string;
  code: string;
  name: string;
  website?: string;
  instagram?: string;
  tiktok?: string;
  description?: string;
  logo?: string;
}

export interface OutletShift {
  day: string;
  isOpen: boolean;
  is24Hours: boolean;
  openTime: string;
  closeTime: string;
}

export interface Outlet {
  id: string;
  businessId: string;

  name: string;
  code: string;
  phone: string;
  address: string;
  zipCode: string;
  timezone: 'WIB' | 'WITA' | 'WIT';

  brandId: string;
  companyId: string;
  companId?: string;

  isActive: boolean;

  latitude: number | null;
  longitude: number | null;

  region: string;
  provinceId: string;
  provinceName: string;
  cityId: string;
  cityName: string;
  districtId: string;
  districtName: string;
  villageId: string;
  villageName: string;

  schedule: OutletShift[];

  createdAt?: string;
  updatedAt?: string;
}

// --- Floor Plan (Sections & Tables) ---
export interface OutletSection {
  id: string;
  businessId: string;
  outletId: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
}

export type TableStatus = 'available' | 'occupied' | 'reserved' | 'inactive';

export interface OutletTable {
  id: string;
  businessId: string;
  outletId: string;

  sectionId?: string | null;
  type?: TableShape; // ✅ add this

  name: string;
  status: TableStatus;

  x?: number;
  y?: number;
  w?: number;
  h?: number;

  seats: number;
  minOrder?: number;

  // ✅ QRConfig additions (kept optional to avoid breaking other pages)
  catalogId?: string;
  fees?: TableFees;

  createdAt?: string;
  updatedAt?: string;
}


// --- AI Usage Logging ---
export interface AIUsageLog {
  id: string;
  user_id: string;
  business_id: string;
  timestamp: string;
  model_name: string;
  context: string;
  prompt_text: string;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  estimated_cost_idr: number;
}

// --- Option Group Types ---
export interface OptionItem {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
}

export interface LinkedProduct {
  id: string;
  name: string;
  sku: string;
  status: 'active' | 'inactive';
  image?: string;
}

export interface OptionGroup {
  id: string;
  name: string;
  type: 'single' | 'multiple' | 'quantity';
  isRequired: boolean;
  min: number;
  max: number;
  options: OptionItem[];
  linkedProducts?: LinkedProduct[];
  lastEdited: string;
  businessId: string;
}

// --- Inventory & CRM Types ---
export interface RawMaterial {
  id: string;
  name: string;
  unit: string;
  minStock: number;
  currentStock: number;
  costPerUnit: number;
  category: string;
  businessId: string;
}

export interface OrderHistory {
  id: string;
  date: string;
  outletId: string;
  outletName: string;
  items: string[];
  total: number;
  status: 'Completed' | 'Cancelled';
}

export interface Customer {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  email: string;
  totalOrders: number;
  totalSpend: number;
  firstVisit: string;
  lastVisit: string;
  memberTier: string;
  history: OrderHistory[];
}

export interface ReceiptConfig {
  id: string;
  businessId: string;

  showLogo: boolean;
  showOutletName: boolean;
  showAddress: boolean;
  headerText: string;

  showTransactionNo: boolean;
  showDate: boolean;
  showCashier: boolean;
  showTable: boolean;
  showOrderType: boolean;
  showCustomerName: boolean;

  showModifiers: boolean;

  showTaxSummary: boolean;
  showRounding: boolean;

  footerText: string;

  showSocialMedia: boolean;
  showWifi: boolean;

  printerWidth: '80mm' | '58mm';
}

export type SalesChannel =
  | 'POS'
  | 'QR_TABLE'
  | 'QR_DINAMIS'
  | 'SELF_SERVICE'
  | 'GoFood'
  | 'GrabFood'
  | 'ShopeeFood'
  | string;

export interface Catalog {
  id: string;
  externalId?: string;
  businessId: string;

  name: string;
  description?: string;

  channels: SalesChannel[];

  itemCount: number;

  isActive: boolean;

  isFinalPrice?: boolean;

  createdAt?: string;
  updatedAt?: string;
}

// src/types.ts (PATCH: add these near your other domain types)

export type ChannelType = 'Offline' | 'Online' | 'Hybrid' | string;

export interface ChannelTemplate {
  id: string;
  name: string;
  type: ChannelType;
  fee: number;
  isActive: boolean;
  color: string;
  isLocked?: boolean;
  isComingSoon?: boolean;
}

export interface Channel extends ChannelTemplate {
  businessId: string;
  outletId: string;
}

export interface POSFeeSetting {
  enabled: boolean;
  value: number;
}

export interface POSCustomFee {
  id: string;
  name: string;
  value: number;
  type: 'percent' | 'fixed';
}

export interface POSOrderTypeFees {
  service: POSFeeSetting;
  tax: POSFeeSetting;
  custom: POSCustomFee[];
}

export interface POSOrderType {
  id: string;
  name: string;
  fees: POSOrderTypeFees;
}

export interface POSConfig {
  id: string;
  businessId: string;
  outletId: string;
  channelId: string;
  orderTypes: POSOrderType[];
  createdAt?: string;
  updatedAt?: string;
}

// --- QR / Table Fees Types (stored on tables) ---
export interface FeeSetting {
  enabled: boolean;
  value: number;
}

export interface CustomFee {
  id: string;
  name: string;
  value: number;
  type: 'percent' | 'fixed';
}

export interface TableFees {
  service: FeeSetting;
  tax: FeeSetting;
  custom: CustomFee[];
}

export type TableShape = 'Square' | 'Round';

// --- Loyalty Types ---
export interface LoyaltyTier {
  id: string;
  businessId: string;
  name: string;
  minSpend: number;
  pointMultiplier: number;
  color: string;
  description?: string;
}

export type LoyaltyRewardType = 'free_product' | 'flat_discount' | 'percent_discount';

export interface LoyaltyReward {
  id: string;
  businessId: string;
  name: string;
  type: LoyaltyRewardType;
  pointsCost: number;
  value?: number;
  productName?: string;
  description?: string;
  isActive: boolean;
}

export type LoyaltyCampaignType = 'weekly' | 'happy_hour' | 'seasonal';

export interface LoyaltyCampaign {
  id: string;
  businessId: string;
  name: string;
  type: LoyaltyCampaignType;
  multiplier: number;
  isActive: boolean;

  days?: string[];
  startTime?: string;
  endTime?: string;
  startDate?: string;
  endDate?: string;
}

export interface LoyaltySettings {
  id: string;
  businessId: string;

  isEnabled: boolean;
  earningRate: number;
  calcBasis: 'subtotal' | 'total';
  excludeTaxService: boolean;
  excludePromos: boolean;

  expiryMonths: number;
  minRedemptionPoints: number;
}

// ✅ ADD THIS (near your other domain types)
export interface Product {
  id: string;
  businessId: string;

  sku: string;
  name: string;

  category: string;
  subCategory: string;

  description?: string;

  // IMPORTANT: catalogs harus ID katalog (ex: "CAT-001"), bukan nama
  catalogs: string[];

  price: number;

  status: 'active' | 'inactive';

  image?: string;

  createdAt?: string;
  updatedAt?: string;
}

// ✅ ADD: Bundle types (for bundles table)
export interface BundleItemSummary {
  name: string;
  quantity: number;
  sku?: string;
  image?: string;
}

export interface Bundle {
  id: string;
  businessId: string;

  name: string;
  category: string;
  subCategory: string;

  price: number;
  originalPrice: number;

  status: 'active' | 'inactive';

  items: BundleItemSummary[];
  catalogs: string[];

  image?: string;

  createdAt?: string;
  updatedAt?: string;
}

// 1) Update Category subCategories to be usable by AddBundlePage
export interface Category {
  id: string;
  businessId: string;
  name: string;
  code?: string;
  subCategories?: { id?: string; name: string; code?: string }[]; // ✅ change from any[] to {name}[]
}

// 2) Update BundleItemSummary to support storing product ref + image
export interface BundleItemSummary {
  id?: string; // ✅ add
  name: string;
  quantity: number;
  sku?: string;
  image?: string;
}

// 3) Update Bundle to include fields used in AddBundlePage
export interface Bundle {
  id: string;
  businessId: string;

  name: string;
  sku?: string; // ✅ add
  category: string;
  subCategory: string;

  description?: string; // ✅ add

  price: number;
  originalPrice: number;

  status: 'active' | 'inactive';

  items: BundleItemSummary[];
  catalogs: string[];

  image?: string;

  createdAt?: string;
  updatedAt?: string;
}

// --- Report Types ---
export interface SalesReportItem {
  id: string;
  businessId: string;
  date: string; // YYYY-MM-DD
  outletId: string;
  outlet: string; // denormalized display name
  transactions: number;
  gross: number;
  discount: number;
  service: number;
  tax: number;
}

export interface MenuReportItem {
  id: string;
  businessId: string;
  date: string; // YYYY-MM-DD
  menuId: string;
  sku: string;
  menuName: string;
  image?: string;
  outletId: string;
  outletName: string;
  qty: number;
  total: number;
}

export interface StockReportItem {
  id: string;
  businessId: string;
  date: string; // YYYY-MM-DD
  outletId: string;
  outlet: string;
  item: string;
  unit: string;
  initial: number;
  in: number;
  out: number;
  cogs: number; // cost per unit
}

export interface PnLReportItem {
  id: string;
  businessId: string;
  date: string; // YYYY-MM-DD
  outletId: string;
  outlet: string;
  revenue: number;
  cogs: number;
  expenses: number;
}
