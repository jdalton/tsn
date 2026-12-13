// Domain model module: defines three entities — warehouse, product and sale record — for the generic utilities to instantiate with concrete types.
export interface Warehouse {
  id: string;
  city: string;
  capacity: number;
}

export interface Product {
  sku: string;
  name: string;
  category: string;
  unitPrice: number;
}

export interface Sale {
  sku: string;
  warehouseId: string;
  units: number;
}
