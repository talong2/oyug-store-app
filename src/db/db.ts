import Dexie, { type Table } from 'dexie';

export interface CreditCust {
  id?: number;
  created_at?: Date;
  full_name: string;
  contact_number: string;
  address: string;
  notes: string;
}

export interface CreditStatus {
  id?: number;
  created_at?: Date;
  description: string;
}

export interface CreditTransaction {
  id?: number;
  created_at?: Date;
  customer_id: number;
  sale_id: number;
  amount: number;
  amount_paid: number;
  status: number;
}

export interface CustomerType {
  id?: number;
  created_at?: Date;
  description: string;
}

export interface InventoryBatch {
  id?: number;
  supabase_id?: number;
  created_at?: Date;
  rice_type_id: number;
  source_purchase_item_id: number;
  sacks_remaining: number;
  opened_sacks_count: number;
  status: number;
  synced?: boolean;
  weight_kg: number;
  opened_kg_remaining: number;
}

export interface PaymentMethod {
  id?: number;
  created_at?: Date;
  description: string;
}

export interface PriceHistory {
  id?: number;
  created_at?: Date;
  product_variant_id: number;
  old_price: number;
  new_price: number;
  change_by_user_id: number;
}

export interface ProductStatus {
  id?: number;
  created_at?: Date;
  description: string;
}

export interface PurchaseItem {
  id?: number;
  supabase_id?: number;
  created_at?: Date;
  purchase_order_id: number;
  rice_type_id: number;
  quantity_sacks: number;
  sack_weight_kg: number;
  cost_per_kg: number;
  synced?: boolean;
}

export interface PurchaseOrder {
  id?: number;
  supabase_id?: number;
  created_at?: Date;
  supplier_id: number;
  received_by_user_id: number;
  total_cost: number;
  synced?: boolean;
}

export interface RiceType {
  id?: number;
  supabase_id?: number;
  created_at?: Date;
  name: string;
  description: string;
  is_active: boolean;
  synced?: boolean;
}

export interface RiceTypeVariant {
  id?: number;
  supabase_id?: number;
  created_at?: Date;
  rice_type_id: number;
  weight_kg: number;
  selling_price: number;
  is_sack: boolean;
  synced?: boolean;
}

export interface SaleItem {
  id?: number;
  created_at?: Date;
  sale_id: number;
  product_variant_id: number;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Sale {
  id?: number;
  created_at?: Date;
  sold_by_user_id: number;
  total: number;
  receipt_number: string;
  customer_type: number;
  payment_method: number;
  synced?: boolean;
}

export interface Supplier {
  id?: number;
  created_at?: Date;
  name: string;
  contact_number: string;
  address: string;
}

class OyugStoreDB extends Dexie {
  credit_customers!: Table<CreditCust>;
  credit_statuses!: Table<CreditStatus>;
  credit_transactions!: Table<CreditTransaction>;
  customer_types!: Table<CustomerType>;
  inventory_batches!: Table<InventoryBatch>;
  payment_methods!: Table<PaymentMethod>;
  price_history!: Table<PriceHistory>;
  product_statuses!: Table<ProductStatus>;
  purchase_items!: Table<PurchaseItem>;
  purchase_orders!: Table<PurchaseOrder>;
  rice_types!: Table<RiceType>;
  rice_type_variants!: Table<RiceTypeVariant>;
  sale_items!: Table<SaleItem>;
  sales!: Table<Sale>;
  suppliers!: Table<Supplier>;

  constructor() {
    super('oyug_store');
    this.version(1).stores({
      credit_customers:   '++id, full_name',
      credit_statuses:    '++id',
      credit_transactions: '++id, customer_id, sale_id, status, synced',
      customer_types:     '++id',
      inventory_batches: '++id, rice_type_id, status, synced',
      payment_methods:    '++id',
      price_history:      '++id, product_variant_id',
      product_statuses:   '++id',
      purchase_items:    '++id, purchase_order_id, rice_type_id, synced',
      purchase_orders:   '++id, supplier_id, synced',
      rice_types:         '++id, name, is_active',
      rice_type_variants: '++id, rice_type_id',
      sale_items:        '++id, sale_id, product_variant_id, synced',
      sales:              '++id, synced, created_at, receipt_number',
      suppliers:          '++id, name',
    });

    this.version(2).stores({
      inventory_batches: '++id, rice_type_id, status, synced',
    });

    // v3: add supabase_id mapping fields for two-way sync
    this.version(3).stores({
      rice_types:         '++id, name, is_active, synced, supabase_id',
      rice_type_variants: '++id, rice_type_id, synced, supabase_id',
      purchase_orders:   '++id, supplier_id, synced, supabase_id',
      purchase_items:    '++id, purchase_order_id, rice_type_id, synced, supabase_id',
      inventory_batches: '++id, rice_type_id, status, synced, supabase_id',
    });
  }
}

export const db = new OyugStoreDB();