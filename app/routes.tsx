
import React from 'react';
import { createHashRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { AppShell } from './AppShell';
import { PlaceholderPage } from '../pages/app/PlaceholderPage';
import { DashboardPage } from '../pages/DashboardPage';
import { OrdersPage } from '../pages/OrdersPage';
import { POSPage } from '../pages/POSPage';
import { KDSPage } from '../pages/KDSPage';
import { ProductsPage } from '../pages/ProductsPage';
import { AddProductPage } from '../pages/AddProductPage';
import { CategoriesPage } from '../pages/CategoriesPage';
import { BundlePage } from '../pages/BundlePage';
import { AddBundlePage } from '../pages/AddBundlePage';
import { OutletListPage } from '../pages/OutletListPage';
import { EditOutletPage } from '../pages/EditOutletPage';
import { ChannelListPage } from '../pages/ChannelListPage';
import { ChannelConfigPage } from '../pages/ChannelConfigPage';
import { QRConfigPage } from '../pages/QRConfigPage'; 
import { POSConfigPage } from '../pages/POSConfigPage'; 
import { OutletEmployeesPage } from '../pages/OutletEmployeesPage';
import { OptionGroupsPage } from '../pages/OptionGroupsPage';
import { AddOptionGroupPage } from '../pages/AddOptionGroupPage';
import { CatalogsPage } from '../pages/CatalogsPage';
import { AddCatalogPage } from '../pages/AddCatalogPage';
import { CompanyListPage } from '../pages/CompanyListPage';
import { EditCompanyPage } from '../pages/EditCompanyPage';
import { BrandListPage } from '../pages/BrandListPage';
import { EditBrandPage } from '../pages/EditBrandPage';
import { EmployeeListPage } from '../pages/EmployeeListPage';
import { AccessControlPage } from '../pages/AccessControlPage';
import { EditAccessRolePage } from '../pages/EditAccessRolePage';
import { PaymentMethodsPage } from '../pages/PaymentMethodsPage';
import { DisbursementHistoryPage } from '../pages/DisbursementHistoryPage';
import { DisbursementSettingsPage } from '../pages/DisbursementSettingsPage';
import { ReceiptSettingsPage } from '../pages/ReceiptSettingsPage';
import { TableLayoutPage } from '../pages/TableLayoutPage';
import { TableListPage } from '../pages/TableListPage';
import { CustomerListPage } from '../pages/CustomerListPage';
import { LoyaltyPage } from '../pages/LoyaltyPage';
import { StaffShiftPage } from '../pages/StaffShiftPage'; 
import { ShiftSchedulePage } from '../pages/ShiftSchedulePage'; 
import { AttendancePage } from '../pages/AttendancePage';
import { RawMaterialsPage } from '../pages/RawMaterialsPage'; 
import { RecipesPage } from '../pages/RecipesPage'; 
import { SalesReportPage, StockReportPage, PnLReportPage, MenuReportPage } from '../pages/ReportsPage';
import { BusinessSelectionPage } from '../pages/BusinessSelectionPage';
// import { InventoryHistoryPage } from '../pages/InventoryHistoryPage';
import SelectOutletPage from '../pages/SelectOutletPage';
import LoginPage from '../pages/LoginPage';

export const router = createHashRouter([
  {
    path: '/login',
    // Since App.tsx handles unauthenticated state by rendering LoginPage directly,
    // if the Router is active, it means the user IS authenticated.
    // Therefore, hitting /login within the router should redirect to the next step.
    element: <Navigate to="/select-business" replace />
  },
  {
    path: '/select-business',
    element: <BusinessSelectionPage />
  },
  {
    path: '/select-outlet',
    element: <SelectOutletPage />
  },
  {
    path: '/app',
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      
      // Bisnis
      { path: 'company', element: <CompanyListPage /> },
      { path: 'company/new', element: <EditCompanyPage /> },
      { path: 'company/:id', element: <EditCompanyPage /> },
      
      { path: 'brand', element: <BrandListPage /> },
      { path: 'brand/new', element: <EditBrandPage /> },
      { path: 'brand/:id', element: <EditBrandPage /> },

      { path: 'outlets', element: <OutletListPage /> },
      { path: 'outlets/:id', element: <EditOutletPage /> },
      
      // Bisnis Configuration
      { path: 'payment-methods', element: <PaymentMethodsPage /> },
      { path: 'receipts', element: <ReceiptSettingsPage /> },
      
      // User & Access
      { path: 'users', element: <EmployeeListPage /> },
      { path: 'access', element: <AccessControlPage /> },
      { path: 'access/new', element: <EditAccessRolePage /> },
      { path: 'access/:id', element: <EditAccessRolePage /> },

      // Transaksi
      { path: 'pos', element: <POSPage /> },
      { path: 'orders', element: <OrdersPage /> },
      { path: 'kds', element: <KDSPage /> },
      
      // Produk & Menu
      { path: 'products', element: <ProductsPage /> },
      { path: 'products/new', element: <AddProductPage /> },
      { path: 'products/:id', element: <AddProductPage /> },
      { path: 'bundles', element: <BundlePage /> },
      { path: 'bundles/new', element: <AddBundlePage /> },
      { path: 'bundles/:id', element: <AddBundlePage /> },
      { path: 'option-groups', element: <OptionGroupsPage /> },
      { path: 'option-groups/new', element: <AddOptionGroupPage /> },
      { path: 'option-groups/:id', element: <AddOptionGroupPage /> },
      { path: 'categories', element: <CategoriesPage /> },
      { path: 'catalogs', element: <CatalogsPage /> },
      { path: 'catalogs/new', element: <AddCatalogPage /> },
      { path: 'catalogs/:id', element: <AddCatalogPage /> },
      
      // Stock / Inventory (New)
      { path: 'raw-materials', element: <RawMaterialsPage /> },
      { path: 'recipes', element: <RecipesPage /> },
      // { path: 'inventory-log', element: <InventoryHistoryPage /> }, nanti dibuat pas meshal udah selesai bikin POS lite
      
      // Pembayaran
      { path: 'payments', element: <PlaceholderPage title="Payments & Transactions" /> },
      { path: 'disbursement/riwayat', element: <DisbursementHistoryPage /> },
      { path: 'disbursement/pengaturan', element: <DisbursementSettingsPage /> },
      
      // Operasional
      { path: 'tables', element: <TableListPage /> },
      { path: 'tables/:id', element: <TableLayoutPage /> },
      { path: 'customers', element: <CustomerListPage /> }, 
      { path: 'loyalty', element: <LoyaltyPage /> }, 
      { path: 'staff', element: <StaffShiftPage /> }, 
      { path: 'shifts', element: <ShiftSchedulePage /> }, 
      { path: 'attendance', element: <AttendancePage /> }, 
      
      // Laporan (Updated)
      { path: 'reports', element: <Navigate to="reports/sales" replace /> },
      { path: 'reports/sales', element: <SalesReportPage /> },
      { path: 'reports/menu', element: <MenuReportPage /> },
      { path: 'reports/stock', element: <StockReportPage /> },
      { path: 'reports/pnl', element: <PnLReportPage /> },
      
      // Pengaturan
      { path: 'settings', element: <PlaceholderPage title="Outlet Settings" /> },
      { path: 'channels', element: <ChannelListPage /> },
      { path: 'channels/:id', element: <ChannelConfigPage /> },
      { path: 'channels/:channelId/outlet/:outletId', element: <OutletEmployeesPage /> },
      { path: 'channels/:channelId/outlet/:outletId/qr-config', element: <QRConfigPage /> },
      { path: 'channels/:channelId/outlet/:outletId/pos-config', element: <POSConfigPage /> }, 
    ],
  },
  { path: '*', element: <Navigate to="/select-business" replace /> }
]);
