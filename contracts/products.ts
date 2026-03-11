
import { z } from 'zod';

export const ProductStatusSchema = z.enum(['active', 'inactive']);

export const ProductCreateSchema = z.object({
  name: z.string().min(1, "Nama menu wajib diisi"),
  sku: z.string().min(1, "SKU wajib diisi"),
  category: z.string().default(''),
  subCategory: z.string().default(''),
  description: z.string().default(''),
  price: z.number().min(0, "Harga tidak boleh negatif"),
  status: ProductStatusSchema.default('active'),
  isTaxable: z.boolean().default(true),
  isServiceCharge: z.boolean().default(true),
  image: z.string().nullable().optional(),
  optionGroups: z.array(z.string()).default([]), // Array of OptionGroup IDs
  catalogs: z.array(z.string()).default([]), // Array of Catalog IDs
  businessId: z.string().min(1, "Business ID wajib diisi"),
});

export type ProductCreate = z.infer<typeof ProductCreateSchema>;

export const ProductUpdateSchema = ProductCreateSchema.partial();

export type ProductUpdate = z.infer<typeof ProductUpdateSchema>;

export const ProductSchema = ProductCreateSchema.extend({
  id: z.string(),
  // Add other DB fields if needed, e.g., created_at
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type Product = z.infer<typeof ProductSchema>;
