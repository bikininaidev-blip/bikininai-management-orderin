export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      access_roles: {
        Row: {
          businessId: string
          companyId: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          permissions: Json
          scopeLevel: string
        }
        Insert: {
          businessId: string
          companyId?: string | null
          created_at?: string
          description?: string | null
          id: string
          name: string
          permissions?: Json
          scopeLevel: string
        }
        Update: {
          businessId?: string
          companyId?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          permissions?: Json
          scopeLevel?: string
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          business_id: string
          context: string
          created_at: string
          estimated_cost_idr: number
          id: string
          input_tokens: number
          model_name: string
          output_tokens: number
          prompt_text: string
          timestamp: string
          total_tokens: number
          user_id: string
        }
        Insert: {
          business_id: string
          context: string
          created_at?: string
          estimated_cost_idr?: number
          id: string
          input_tokens?: number
          model_name: string
          output_tokens?: number
          prompt_text: string
          timestamp: string
          total_tokens?: number
          user_id: string
        }
        Update: {
          business_id?: string
          context?: string
          created_at?: string
          estimated_cost_idr?: number
          id?: string
          input_tokens?: number
          model_name?: string
          output_tokens?: number
          prompt_text?: string
          timestamp?: string
          total_tokens?: number
          user_id?: string
        }
        Relationships: []
      }
      attendance: {
        Row: {
          businessId: string | null
          created_at: string
          data: Json
          id: string
        }
        Insert: {
          businessId?: string | null
          created_at?: string
          data?: Json
          id: string
        }
        Update: {
          businessId?: string | null
          created_at?: string
          data?: Json
          id?: string
        }
        Relationships: []
      }
      attendance_records: {
        Row: {
          businessId: string | null
          clock_in: string | null
          clock_out: string | null
          created_at: string
          date: string
          employeeId: string
          id: string
          outletId: string
          proof_image_url: string | null
          shift_name: string | null
          status: string
          updated_at: string
        }
        Insert: {
          businessId?: string | null
          clock_in?: string | null
          clock_out?: string | null
          created_at?: string
          date: string
          employeeId: string
          id: string
          outletId: string
          proof_image_url?: string | null
          shift_name?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          businessId?: string | null
          clock_in?: string | null
          clock_out?: string | null
          created_at?: string
          date?: string
          employeeId?: string
          id?: string
          outletId?: string
          proof_image_url?: string | null
          shift_name?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      brands: {
        Row: {
          businessId: string | null
          code: string
          created_at: string
          description: string | null
          id: string
          instagram: string | null
          logo: string | null
          name: string
          tiktok: string | null
          website: string | null
        }
        Insert: {
          businessId?: string | null
          code: string
          created_at?: string
          description?: string | null
          id: string
          instagram?: string | null
          logo?: string | null
          name: string
          tiktok?: string | null
          website?: string | null
        }
        Update: {
          businessId?: string | null
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          instagram?: string | null
          logo?: string | null
          name?: string
          tiktok?: string | null
          website?: string | null
        }
        Relationships: []
      }
      bundles: {
        Row: {
          businessId: string
          catalogs: Json
          category: string
          created_at: string
          description: string | null
          id: string
          image: string | null
          items: Json
          name: string
          originalPrice: number
          price: number
          sku: string | null
          status: string
          subCategory: string
        }
        Insert: {
          businessId: string
          catalogs?: Json
          category: string
          created_at?: string
          description?: string | null
          id: string
          image?: string | null
          items?: Json
          name: string
          originalPrice: number
          price: number
          sku?: string | null
          status: string
          subCategory: string
        }
        Update: {
          businessId?: string
          catalogs?: Json
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          image?: string | null
          items?: Json
          name?: string
          originalPrice?: number
          price?: number
          sku?: string | null
          status?: string
          subCategory?: string
        }
        Relationships: []
      }
      businesses: {
        Row: {
          created_at: string
          id: string
          logo: string | null
          name: string
          ownerId: string
          ownerName: string
          plan: string
        }
        Insert: {
          created_at?: string
          id: string
          logo?: string | null
          name: string
          ownerId: string
          ownerName: string
          plan: string
        }
        Update: {
          created_at?: string
          id?: string
          logo?: string | null
          name?: string
          ownerId?: string
          ownerName?: string
          plan?: string
        }
        Relationships: []
      }
      cashier_sessions: {
        Row: {
          businessId: string | null
          created_at: string
          employeeId: string
          end_cash_actual: number | null
          end_cash_expected: number | null
          end_time: string | null
          id: string
          outletId: string
          start_cash: number | null
          start_time: string
          status: string
          updated_at: string
        }
        Insert: {
          businessId?: string | null
          created_at?: string
          employeeId: string
          end_cash_actual?: number | null
          end_cash_expected?: number | null
          end_time?: string | null
          id: string
          outletId: string
          start_cash?: number | null
          start_time?: string
          status?: string
          updated_at?: string
        }
        Update: {
          businessId?: string | null
          created_at?: string
          employeeId?: string
          end_cash_actual?: number | null
          end_cash_expected?: number | null
          end_time?: string | null
          id?: string
          outletId?: string
          start_cash?: number | null
          start_time?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      catalogs: {
        Row: {
          businessId: string
          channels: Json
          created_at: string
          description: string | null
          externalId: string | null
          id: string
          isActive: boolean
          isFinalPrice: boolean
          itemCount: number
          name: string
        }
        Insert: {
          businessId: string
          channels?: Json
          created_at?: string
          description?: string | null
          externalId?: string | null
          id: string
          isActive?: boolean
          isFinalPrice?: boolean
          itemCount?: number
          name: string
        }
        Update: {
          businessId?: string
          channels?: Json
          created_at?: string
          description?: string | null
          externalId?: string | null
          id?: string
          isActive?: boolean
          isFinalPrice?: boolean
          itemCount?: number
          name?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          businessId: string
          code: string | null
          created_at: string
          id: string
          image: string | null
          name: string
          subCategories: Json
        }
        Insert: {
          businessId: string
          code?: string | null
          created_at?: string
          id: string
          image?: string | null
          name: string
          subCategories?: Json
        }
        Update: {
          businessId?: string
          code?: string | null
          created_at?: string
          id?: string
          image?: string | null
          name?: string
          subCategories?: Json
        }
        Relationships: []
      }
      channels: {
        Row: {
          businessId: string
          color: string | null
          created_at: string
          fee: number
          id: string
          isActive: boolean
          isComingSoon: boolean | null
          isLocked: boolean | null
          name: string
          outletId: string
          type: string
        }
        Insert: {
          businessId: string
          color?: string | null
          created_at?: string
          fee?: number
          id: string
          isActive?: boolean
          isComingSoon?: boolean | null
          isLocked?: boolean | null
          name: string
          outletId: string
          type: string
        }
        Update: {
          businessId?: string
          color?: string | null
          created_at?: string
          fee?: number
          id?: string
          isActive?: boolean
          isComingSoon?: boolean | null
          isLocked?: boolean | null
          name?: string
          outletId?: string
          type?: string
        }
        Relationships: []
      }
      channels_template: {
        Row: {
          color: string | null
          created_at: string
          fee: number
          id: string
          isActive: boolean
          isComingSoon: boolean | null
          isLocked: boolean | null
          name: string
          type: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          fee?: number
          id: string
          isActive?: boolean
          isComingSoon?: boolean | null
          isLocked?: boolean | null
          name: string
          type: string
        }
        Update: {
          color?: string | null
          created_at?: string
          fee?: number
          id?: string
          isActive?: boolean
          isComingSoon?: boolean | null
          isLocked?: boolean | null
          name?: string
          type?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          address: string | null
          businessId: string
          code: string
          created_at: string
          email: string | null
          id: string
          logo: string | null
          name: string
          npwp: string | null
          phone: string | null
          type: string
          website: string | null
        }
        Insert: {
          address?: string | null
          businessId: string
          code: string
          created_at?: string
          email?: string | null
          id: string
          logo?: string | null
          name: string
          npwp?: string | null
          phone?: string | null
          type: string
          website?: string | null
        }
        Update: {
          address?: string | null
          businessId?: string
          code?: string
          created_at?: string
          email?: string | null
          id?: string
          logo?: string | null
          name?: string
          npwp?: string | null
          phone?: string | null
          type?: string
          website?: string | null
        }
        Relationships: []
      }
      customers: {
        Row: {
          businessId: string
          created_at: string
          email: string | null
          firstVisit: string | null
          history: Json
          id: string
          lastVisit: string | null
          memberTier: string | null
          name: string
          phone: string
          totalOrders: number
          totalSpend: number
        }
        Insert: {
          businessId: string
          created_at?: string
          email?: string | null
          firstVisit?: string | null
          history?: Json
          id: string
          lastVisit?: string | null
          memberTier?: string | null
          name: string
          phone: string
          totalOrders?: number
          totalSpend?: number
        }
        Update: {
          businessId?: string
          created_at?: string
          email?: string | null
          firstVisit?: string | null
          history?: Json
          id?: string
          lastVisit?: string | null
          memberTier?: string | null
          name?: string
          phone?: string
          totalOrders?: number
          totalSpend?: number
        }
        Relationships: []
      }
      employees: {
        Row: {
          assignedBrandIds: Json
          avatar: string | null
          businessId: string
          companyId: string | null
          created_at: string
          email: string
          id: string
          isActive: boolean
          joinedAt: string
          name: string
          outletAssignments: Json
          phone: string | null
          pin: string | null
          roleId: string
        }
        Insert: {
          assignedBrandIds?: Json
          avatar?: string | null
          businessId: string
          companyId?: string | null
          created_at?: string
          email: string
          id: string
          isActive?: boolean
          joinedAt: string
          name: string
          outletAssignments?: Json
          phone?: string | null
          pin?: string | null
          roleId: string
        }
        Update: {
          assignedBrandIds?: Json
          avatar?: string | null
          businessId?: string
          companyId?: string | null
          created_at?: string
          email?: string
          id?: string
          isActive?: boolean
          joinedAt?: string
          name?: string
          outletAssignments?: Json
          phone?: string | null
          pin?: string | null
          roleId?: string
        }
        Relationships: []
      }
      loyalty_campaigns: {
        Row: {
          businessId: string
          created_at: string
          days: Json
          endDate: string | null
          endTime: string | null
          id: string
          isActive: boolean
          multiplier: number
          name: string
          startDate: string | null
          startTime: string | null
          type: string
        }
        Insert: {
          businessId: string
          created_at?: string
          days?: Json
          endDate?: string | null
          endTime?: string | null
          id: string
          isActive?: boolean
          multiplier?: number
          name: string
          startDate?: string | null
          startTime?: string | null
          type: string
        }
        Update: {
          businessId?: string
          created_at?: string
          days?: Json
          endDate?: string | null
          endTime?: string | null
          id?: string
          isActive?: boolean
          multiplier?: number
          name?: string
          startDate?: string | null
          startTime?: string | null
          type?: string
        }
        Relationships: []
      }
      loyalty_rewards: {
        Row: {
          businessId: string
          created_at: string
          description: string | null
          id: string
          isActive: boolean
          name: string
          pointsCost: number
          productName: string | null
          type: string
          value: number | null
        }
        Insert: {
          businessId: string
          created_at?: string
          description?: string | null
          id: string
          isActive?: boolean
          name: string
          pointsCost?: number
          productName?: string | null
          type: string
          value?: number | null
        }
        Update: {
          businessId?: string
          created_at?: string
          description?: string | null
          id?: string
          isActive?: boolean
          name?: string
          pointsCost?: number
          productName?: string | null
          type?: string
          value?: number | null
        }
        Relationships: []
      }
      loyalty_settings: {
        Row: {
          businessId: string
          calcBasis: string
          created_at: string
          earningRate: number
          excludePromos: boolean
          excludeTaxService: boolean
          expiryMonths: number
          id: string
          isEnabled: boolean
          minRedemptionPoints: number
        }
        Insert: {
          businessId: string
          calcBasis: string
          created_at?: string
          earningRate?: number
          excludePromos?: boolean
          excludeTaxService?: boolean
          expiryMonths?: number
          id: string
          isEnabled?: boolean
          minRedemptionPoints?: number
        }
        Update: {
          businessId?: string
          calcBasis?: string
          created_at?: string
          earningRate?: number
          excludePromos?: boolean
          excludeTaxService?: boolean
          expiryMonths?: number
          id?: string
          isEnabled?: boolean
          minRedemptionPoints?: number
        }
        Relationships: []
      }
      loyalty_tiers: {
        Row: {
          businessId: string
          color: string | null
          created_at: string
          description: string | null
          id: string
          minSpend: number
          name: string
          pointMultiplier: number
        }
        Insert: {
          businessId: string
          color?: string | null
          created_at?: string
          description?: string | null
          id: string
          minSpend?: number
          name: string
          pointMultiplier?: number
        }
        Update: {
          businessId?: string
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          minSpend?: number
          name?: string
          pointMultiplier?: number
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          is_available: boolean
          name: string
          price: number
        }
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          id: string
          is_available?: boolean
          name: string
          price: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_available?: boolean
          name?: string
          price?: number
        }
        Relationships: []
      }
      menu_reports: {
        Row: {
          businessId: string
          created_at: string
          date: string
          id: string
          image: string | null
          menuId: string
          menuName: string
          outletId: string
          outletName: string
          qty: number
          sku: string | null
          total: number
        }
        Insert: {
          businessId: string
          created_at?: string
          date: string
          id: string
          image?: string | null
          menuId: string
          menuName: string
          outletId: string
          outletName: string
          qty?: number
          sku?: string | null
          total?: number
        }
        Update: {
          businessId?: string
          created_at?: string
          date?: string
          id?: string
          image?: string | null
          menuId?: string
          menuName?: string
          outletId?: string
          outletName?: string
          qty?: number
          sku?: string | null
          total?: number
        }
        Relationships: []
      }
      option_groups: {
        Row: {
          businessId: string
          created_at: string
          id: string
          isRequired: boolean
          lastEdited: string | null
          linkedProducts: Json
          max: number
          min: number
          name: string
          options: Json
          type: string
        }
        Insert: {
          businessId: string
          created_at?: string
          id: string
          isRequired?: boolean
          lastEdited?: string | null
          linkedProducts?: Json
          max?: number
          min?: number
          name: string
          options?: Json
          type: string
        }
        Update: {
          businessId?: string
          created_at?: string
          id?: string
          isRequired?: boolean
          lastEdited?: string | null
          linkedProducts?: Json
          max?: number
          min?: number
          name?: string
          options?: Json
          type?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          businessId: string
          created_at: string
          customer: Json | null
          customerName: string | null
          disbursed_at: string | null
          disbursement_id: string | null
          groupId: string | null
          id: string
          is_disbursed: boolean
          is_xendit: boolean | null
          isSynced: boolean | null
          items: Json
          orderNumber: string
          outletId: string
          payment: Json | null
          paymentStatus: string
          phone: string | null
          serviceCharge: number
          staffId: string | null
          status: string
          statusHistory: Json
          subtotal: number
          tableId: string | null
          tableName: string | null
          tax: number
          timestamps: Json
          totalAmount: number
          type: string
          updated_at: string | null
        }
        Insert: {
          businessId: string
          created_at: string
          customer?: Json | null
          customerName?: string | null
          disbursed_at?: string | null
          disbursement_id?: string | null
          groupId?: string | null
          id: string
          is_disbursed?: boolean
          is_xendit?: boolean | null
          isSynced?: boolean | null
          items?: Json
          orderNumber: string
          outletId: string
          payment?: Json | null
          paymentStatus: string
          phone?: string | null
          serviceCharge?: number
          staffId?: string | null
          status: string
          statusHistory?: Json
          subtotal?: number
          tableId?: string | null
          tableName?: string | null
          tax?: number
          timestamps?: Json
          totalAmount?: number
          type: string
          updated_at?: string | null
        }
        Update: {
          businessId?: string
          created_at?: string
          customer?: Json | null
          customerName?: string | null
          disbursed_at?: string | null
          disbursement_id?: string | null
          groupId?: string | null
          id?: string
          is_disbursed?: boolean
          is_xendit?: boolean | null
          isSynced?: boolean | null
          items?: Json
          orderNumber?: string
          outletId?: string
          payment?: Json | null
          paymentStatus?: string
          phone?: string | null
          serviceCharge?: number
          staffId?: string | null
          status?: string
          statusHistory?: Json
          subtotal?: number
          tableId?: string | null
          tableName?: string | null
          tax?: number
          timestamps?: Json
          totalAmount?: number
          type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      disbursement_fee_rules: {
        Row: {
          created_at: string
          currency: string
          id: string
          is_active: boolean
          name: string
          payout_fee_tax_ratio: number
          payout_fixed_fee: number
          qris_fee_ratio: number
          settlement_hold_days: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          name: string
          payout_fee_tax_ratio: number
          payout_fixed_fee: number
          qris_fee_ratio: number
          settlement_hold_days?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          name?: string
          payout_fee_tax_ratio?: number
          payout_fixed_fee?: number
          qris_fee_ratio?: number
          settlement_hold_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      disbursement_request_logs: {
        Row: {
          created_at: string
          disbursement_request_id: string | null
          id: string
          log_type: string
          message: string | null
          payload: Json
          status_code: number | null
        }
        Insert: {
          created_at?: string
          disbursement_request_id?: string | null
          id?: string
          log_type: string
          message?: string | null
          payload?: Json
          status_code?: number | null
        }
        Update: {
          created_at?: string
          disbursement_request_id?: string | null
          id?: string
          log_type?: string
          message?: string | null
          payload?: Json
          status_code?: number | null
        }
        Relationships: []
      }
      disbursement_request_orders: {
        Row: {
          business_id: string
          created_at: string
          disbursement_request_id: string
          id: string
          net_amount: number
          order_amount: number
          order_id: string
          outlet_id: string
          qris_fee_amount: number
        }
        Insert: {
          business_id: string
          created_at?: string
          disbursement_request_id: string
          id?: string
          net_amount?: number
          order_amount?: number
          order_id: string
          outlet_id: string
          qris_fee_amount?: number
        }
        Update: {
          business_id?: string
          created_at?: string
          disbursement_request_id?: string
          id?: string
          net_amount?: number
          order_amount?: number
          order_id?: string
          outlet_id?: string
          qris_fee_amount?: number
        }
        Relationships: []
      }
      disbursement_requests: {
        Row: {
          account_holder_name: string
          account_number: string
          business_id: string
          channel_code: string
          created_at: string
          currency: string
          description: string | null
          disbursed_at: string | null
          disbursement_id: string
          disbursement_setting_id: string | null
          error_message: string | null
          fee_rule_id: string | null
          gross_amount: number
          id: string
          idempotency_key: string
          metadata: Json
          net_amount: number
          order_count: number
          outlet_id: string
          payout_fee_amount: number
          processed_at: string | null
          qris_fee_amount: number
          request_source: string
          requested_at: string | null
          scheduled_for_date: string | null
          status: string
          updated_at: string
          xendit_payout_id: string | null
          xendit_reference_id: string | null
        }
        Insert: {
          account_holder_name: string
          account_number: string
          business_id: string
          channel_code: string
          created_at?: string
          currency?: string
          description?: string | null
          disbursed_at?: string | null
          disbursement_id: string
          disbursement_setting_id?: string | null
          error_message?: string | null
          fee_rule_id?: string | null
          gross_amount: number
          id?: string
          idempotency_key: string
          metadata?: Json
          net_amount: number
          order_count?: number
          outlet_id: string
          payout_fee_amount?: number
          processed_at?: string | null
          qris_fee_amount?: number
          request_source?: string
          requested_at?: string | null
          scheduled_for_date?: string | null
          status?: string
          updated_at?: string
          xendit_payout_id?: string | null
          xendit_reference_id?: string | null
        }
        Update: {
          account_holder_name?: string
          account_number?: string
          business_id?: string
          channel_code?: string
          created_at?: string
          currency?: string
          description?: string | null
          disbursed_at?: string | null
          disbursement_id?: string
          disbursement_setting_id?: string | null
          error_message?: string | null
          fee_rule_id?: string | null
          gross_amount?: number
          id?: string
          idempotency_key?: string
          metadata?: Json
          net_amount?: number
          order_count?: number
          outlet_id?: string
          payout_fee_amount?: number
          processed_at?: string | null
          qris_fee_amount?: number
          request_source?: string
          requested_at?: string | null
          scheduled_for_date?: string | null
          status?: string
          updated_at?: string
          xendit_payout_id?: string | null
          xendit_reference_id?: string | null
        }
        Relationships: []
      }
      disbursement_settings: {
        Row: {
          account_holder_name: string
          account_number: string
          business_id: string
          channel_code: string
          created_at: string
          id: string
          is_active: boolean
          last_reauthenticated_at: string | null
          outlet_id: string
          updated_at: string
        }
        Insert: {
          account_holder_name: string
          account_number: string
          business_id: string
          channel_code: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_reauthenticated_at?: string | null
          outlet_id: string
          updated_at?: string
        }
        Update: {
          account_holder_name?: string
          account_number?: string
          business_id?: string
          channel_code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_reauthenticated_at?: string | null
          outlet_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      disbursement_webhook_logs: {
        Row: {
          disbursement_request_id: string | null
          event_name: string | null
          headers: Json
          id: string
          payload: Json
          process_result: string | null
          processed_at: string | null
          received_at: string
          reference_id: string | null
          status: string | null
          xendit_payout_id: string | null
        }
        Insert: {
          disbursement_request_id?: string | null
          event_name?: string | null
          headers?: Json
          id?: string
          payload?: Json
          process_result?: string | null
          processed_at?: string | null
          received_at?: string
          reference_id?: string | null
          status?: string | null
          xendit_payout_id?: string | null
        }
        Update: {
          disbursement_request_id?: string | null
          event_name?: string | null
          headers?: Json
          id?: string
          payload?: Json
          process_result?: string | null
          processed_at?: string | null
          received_at?: string
          reference_id?: string | null
          status?: string | null
          xendit_payout_id?: string | null
        }
        Relationships: []
      }
      outlet_product_status_configs: {
        Row: {
          businessId: string
          created_at: string
          id: string
          isActive: boolean
          outletId: string
          productId: string
          updated_at: string
        }
        Insert: {
          businessId: string
          created_at?: string
          id?: string
          isActive?: boolean
          outletId: string
          productId: string
          updated_at?: string
        }
        Update: {
          businessId?: string
          created_at?: string
          id?: string
          isActive?: boolean
          outletId?: string
          productId?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_opsc_business"
            columns: ["businessId"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_opsc_outlet"
            columns: ["outletId"]
            isOneToOne: false
            referencedRelation: "outlets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_opsc_product"
            columns: ["productId"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      outlets: {
        Row: {
          address: string
          brandId: string
          businessId: string
          cityId: string | null
          cityName: string | null
          code: string
          companyId: string
          created_at: string
          districtId: string | null
          districtName: string | null
          id: string
          isActive: boolean
          latitude: number | null
          longitude: number | null
          name: string
          phone: string
          provinceId: string | null
          provinceName: string | null
          region: string | null
          schedule: Json
          timezone: string | null
          villageId: string | null
          villageName: string | null
          zipCode: string | null
        }
        Insert: {
          address: string
          brandId: string
          businessId: string
          cityId?: string | null
          cityName?: string | null
          code: string
          companyId: string
          created_at?: string
          districtId?: string | null
          districtName?: string | null
          id: string
          isActive?: boolean
          latitude?: number | null
          longitude?: number | null
          name: string
          phone: string
          provinceId?: string | null
          provinceName?: string | null
          region?: string | null
          schedule?: Json
          timezone?: string | null
          villageId?: string | null
          villageName?: string | null
          zipCode?: string | null
        }
        Update: {
          address?: string
          brandId?: string
          businessId?: string
          cityId?: string | null
          cityName?: string | null
          code?: string
          companyId?: string
          created_at?: string
          districtId?: string | null
          districtName?: string | null
          id?: string
          isActive?: boolean
          latitude?: number | null
          longitude?: number | null
          name?: string
          phone?: string
          provinceId?: string | null
          provinceName?: string | null
          region?: string | null
          schedule?: Json
          timezone?: string | null
          villageId?: string | null
          villageName?: string | null
          zipCode?: string | null
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          businessId: string
          created_at: string
          id: string
          isActive: boolean
          mdr: number
          name: string
          type: string
        }
        Insert: {
          businessId: string
          created_at?: string
          id: string
          isActive?: boolean
          mdr?: number
          name: string
          type: string
        }
        Update: {
          businessId?: string
          created_at?: string
          id?: string
          isActive?: boolean
          mdr?: number
          name?: string
          type?: string
        }
        Relationships: []
      }
      xendit_bank_channel: {
        Row: {
          channel_code: string
          channel_name: string
          channel_type: string
          country: string
          created_at: string
          currencies: string
          flight_time: string | null
          is_active: boolean
          max_amount: number
          min_amount: number
          updated_at: string
        }
        Insert: {
          channel_code: string
          channel_name: string
          channel_type: string
          country: string
          created_at?: string
          currencies: string
          flight_time?: string | null
          is_active?: boolean
          max_amount: number
          min_amount: number
          updated_at?: string
        }
        Update: {
          channel_code?: string
          channel_name?: string
          channel_type?: string
          country?: string
          created_at?: string
          currencies?: string
          flight_time?: string | null
          is_active?: boolean
          max_amount?: number
          min_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      pnl_reports: {
        Row: {
          businessId: string
          cogs: number
          created_at: string
          date: string
          expenses: number
          id: string
          outlet: string
          outletId: string
          revenue: number
        }
        Insert: {
          businessId: string
          cogs?: number
          created_at?: string
          date: string
          expenses?: number
          id: string
          outlet: string
          outletId: string
          revenue?: number
        }
        Update: {
          businessId?: string
          cogs?: number
          created_at?: string
          date?: string
          expenses?: number
          id?: string
          outlet?: string
          outletId?: string
          revenue?: number
        }
        Relationships: []
      }
      pos_configs: {
        Row: {
          businessId: string
          channelId: string
          created_at: string
          id: string
          orderTypes: Json
          outletId: string
        }
        Insert: {
          businessId: string
          channelId: string
          created_at?: string
          id: string
          orderTypes?: Json
          outletId: string
        }
        Update: {
          businessId?: string
          channelId?: string
          created_at?: string
          id?: string
          orderTypes?: Json
          outletId?: string
        }
        Relationships: []
      }
      pos_sessions: {
        Row: {
          businessId: string
          created_at: string
          employeeId: string
          expires_at: string | null
          id: string
          last_seen_at: string
          meta: Json
          outletId: string
          session_token: string
          status: string
          updated_at: string
        }
        Insert: {
          businessId: string
          created_at?: string
          employeeId: string
          expires_at?: string | null
          id: string
          last_seen_at?: string
          meta?: Json
          outletId: string
          session_token: string
          status?: string
          updated_at?: string
        }
        Update: {
          businessId?: string
          created_at?: string
          employeeId?: string
          expires_at?: string | null
          id?: string
          last_seen_at?: string
          meta?: Json
          outletId?: string
          session_token?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          businessId: string
          catalogs: Json
          category: string
          categoryId: string | null
          created_at: string
          description: string | null
          id: string
          image: string | null
          is_available: boolean
          isServiceCharge: boolean | null
          isTaxable: boolean | null
          name: string
          optionGroups: Json | null
          price: number
          sku: string | null
          status: string | null
          subCategory: string | null
          subCategoryId: string | null
        }
        Insert: {
          businessId: string
          catalogs?: Json
          category: string
          categoryId?: string | null
          created_at?: string
          description?: string | null
          id: string
          image?: string | null
          is_available?: boolean
          isServiceCharge?: boolean | null
          isTaxable?: boolean | null
          name: string
          optionGroups?: Json | null
          price: number
          sku?: string | null
          status?: string | null
          subCategory?: string | null
          subCategoryId?: string | null
        }
        Update: {
          businessId?: string
          catalogs?: Json
          category?: string
          categoryId?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image?: string | null
          is_available?: boolean
          isServiceCharge?: boolean | null
          isTaxable?: boolean | null
          name?: string
          optionGroups?: Json | null
          price?: number
          sku?: string | null
          status?: string | null
          subCategory?: string | null
          subCategoryId?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatarUrl: string | null
          created_at: string
          email: string
          fullName: string
          id: string
          role: string
          updated_at: string
        }
        Insert: {
          avatarUrl?: string | null
          created_at?: string
          email: string
          fullName: string
          id: string
          role: string
          updated_at?: string
        }
        Update: {
          avatarUrl?: string | null
          created_at?: string
          email?: string
          fullName?: string
          id?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      raw_materials: {
        Row: {
          businessId: string
          category: string | null
          costPerUnit: number
          created_at: string
          currentStock: number
          id: string
          minStock: number
          name: string
          unit: string
        }
        Insert: {
          businessId: string
          category?: string | null
          costPerUnit?: number
          created_at?: string
          currentStock?: number
          id: string
          minStock?: number
          name: string
          unit: string
        }
        Update: {
          businessId?: string
          category?: string | null
          costPerUnit?: number
          created_at?: string
          currentStock?: number
          id?: string
          minStock?: number
          name?: string
          unit?: string
        }
        Relationships: []
      }
      receipt_settings: {
        Row: {
          businessId: string
          config: Json
          created_at: string
          footerText: string | null
          headerText: string | null
          id: string
          printerWidth: string | null
          showAddress: boolean
          showCashier: boolean
          showCustomerName: boolean
          showDate: boolean
          showLogo: boolean
          showModifiers: boolean
          showOrderType: boolean
          showOutletName: boolean
          showRounding: boolean
          showSocialMedia: boolean
          showTable: boolean
          showTaxSummary: boolean
          showTransactionNo: boolean
          showWifi: boolean
        }
        Insert: {
          businessId: string
          config?: Json
          created_at?: string
          footerText?: string | null
          headerText?: string | null
          id: string
          printerWidth?: string | null
          showAddress?: boolean
          showCashier?: boolean
          showCustomerName?: boolean
          showDate?: boolean
          showLogo?: boolean
          showModifiers?: boolean
          showOrderType?: boolean
          showOutletName?: boolean
          showRounding?: boolean
          showSocialMedia?: boolean
          showTable?: boolean
          showTaxSummary?: boolean
          showTransactionNo?: boolean
          showWifi?: boolean
        }
        Update: {
          businessId?: string
          config?: Json
          created_at?: string
          footerText?: string | null
          headerText?: string | null
          id?: string
          printerWidth?: string | null
          showAddress?: boolean
          showCashier?: boolean
          showCustomerName?: boolean
          showDate?: boolean
          showLogo?: boolean
          showModifiers?: boolean
          showOrderType?: boolean
          showOutletName?: boolean
          showRounding?: boolean
          showSocialMedia?: boolean
          showTable?: boolean
          showTaxSummary?: boolean
          showTransactionNo?: boolean
          showWifi?: boolean
        }
        Relationships: []
      }
      recipes: {
        Row: {
          businessId: string | null
          created_at: string
          data: Json
          id: string
          ingredients: Json | null
          productId: string | null
          productName: string | null
        }
        Insert: {
          businessId?: string | null
          created_at?: string
          data?: Json
          id: string
          ingredients?: Json | null
          productId?: string | null
          productName?: string | null
        }
        Update: {
          businessId?: string | null
          created_at?: string
          data?: Json
          id?: string
          ingredients?: Json | null
          productId?: string | null
          productName?: string | null
        }
        Relationships: []
      }
      sales_reports: {
        Row: {
          businessId: string
          created_at: string
          date: string
          discount: number
          gross: number
          id: string
          outlet: string
          outletId: string
          service: number
          tax: number
          transactions: number
        }
        Insert: {
          businessId: string
          created_at?: string
          date: string
          discount?: number
          gross?: number
          id: string
          outlet: string
          outletId: string
          service?: number
          tax?: number
          transactions?: number
        }
        Update: {
          businessId?: string
          created_at?: string
          date?: string
          discount?: number
          gross?: number
          id?: string
          outlet?: string
          outletId?: string
          service?: number
          tax?: number
          transactions?: number
        }
        Relationships: []
      }
      sections: {
        Row: {
          businessId: string
          created_at: string
          id: string
          name: string
          outletId: string
        }
        Insert: {
          businessId: string
          created_at?: string
          id: string
          name: string
          outletId: string
        }
        Update: {
          businessId?: string
          created_at?: string
          id?: string
          name?: string
          outletId?: string
        }
        Relationships: []
      }
      shift_assignments: {
        Row: {
          businessId: string | null
          created_at: string
          data: Json
          date: string
          employeeId: string
          id: string
          outletId: string
          shiftId: string
        }
        Insert: {
          businessId?: string | null
          created_at?: string
          data?: Json
          date: string
          employeeId: string
          id: string
          outletId: string
          shiftId: string
        }
        Update: {
          businessId?: string | null
          created_at?: string
          data?: Json
          date?: string
          employeeId?: string
          id?: string
          outletId?: string
          shiftId?: string
        }
        Relationships: []
      }
      shift_templates: {
        Row: {
          businessId: string | null
          color: string | null
          created_at: string
          data: Json
          endTime: string | null
          id: string
          isOvernight: boolean
          name: string | null
          outletId: string | null
          shortName: string | null
          startTime: string | null
          textColor: string | null
        }
        Insert: {
          businessId?: string | null
          color?: string | null
          created_at?: string
          data?: Json
          endTime?: string | null
          id: string
          isOvernight?: boolean
          name?: string | null
          outletId?: string | null
          shortName?: string | null
          startTime?: string | null
          textColor?: string | null
        }
        Update: {
          businessId?: string | null
          color?: string | null
          created_at?: string
          data?: Json
          endTime?: string | null
          id?: string
          isOvernight?: boolean
          name?: string | null
          outletId?: string | null
          shortName?: string | null
          startTime?: string | null
          textColor?: string | null
        }
        Relationships: []
      }
      stock_reports: {
        Row: {
          businessId: string
          cogs: number
          created_at: string
          date: string
          id: string
          in: number
          initial: number
          item: string
          out: number
          outlet: string
          outletId: string
          unit: string
        }
        Insert: {
          businessId: string
          cogs?: number
          created_at?: string
          date: string
          id: string
          in?: number
          initial?: number
          item: string
          out?: number
          outlet: string
          outletId: string
          unit: string
        }
        Update: {
          businessId?: string
          cogs?: number
          created_at?: string
          date?: string
          id?: string
          in?: number
          initial?: number
          item?: string
          out?: number
          outlet?: string
          outletId?: string
          unit?: string
        }
        Relationships: []
      }
      tables: {
        Row: {
          businessId: string
          catalogId: string | null
          created_at: string
          fees: Json
          h: number | null
          id: string
          minOrder: number
          name: string
          outletId: string
          seats: number
          sectionId: string | null
          status: string
          type: string | null
          w: number | null
          x: number | null
          y: number | null
        }
        Insert: {
          businessId: string
          catalogId?: string | null
          created_at?: string
          fees?: Json
          h?: number | null
          id: string
          minOrder?: number
          name: string
          outletId: string
          seats?: number
          sectionId?: string | null
          status: string
          type?: string | null
          w?: number | null
          x?: number | null
          y?: number | null
        }
        Update: {
          businessId?: string
          catalogId?: string | null
          created_at?: string
          fees?: Json
          h?: number | null
          id?: string
          minOrder?: number
          name?: string
          outletId?: string
          seats?: number
          sectionId?: string | null
          status?: string
          type?: string | null
          w?: number | null
          x?: number | null
          y?: number | null
        }
        Relationships: []
      }
      taxes: {
        Row: {
          businessId: string | null
          created_at: string
          data: Json
          id: string
        }
        Insert: {
          businessId?: string | null
          created_at?: string
          data?: Json
          id: string
        }
        Update: {
          businessId?: string | null
          created_at?: string
          data?: Json
          id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_channels_for_outlet: {
        Args: { p_outlet_id: string }
        Returns: undefined
      }
      is_business_owner: { Args: { biz_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
