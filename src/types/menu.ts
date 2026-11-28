export type CategoryId =
  | 'menu-diario'
  | 'empanadas'
  | 'pizzas'
  | 'napolitanas'
  | 'milanesas'
  | 'cafeteria'
  | 'bebidas';

export type DietaryTag =
  | 'Sugerencia de la casa'
  | 'Para compartir'
  | 'Vegetariano'
  | 'Sin TACC'
  | 'Picante suave'
  | 'Clásico';

export interface MenuCategory {
  id: CategoryId;
  name: string;
  description: string;
  order: number;
}

export interface MenuItem {
  id: string;
  categoryId: CategoryId;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  available: boolean;
  featured?: boolean;
  tags: DietaryTag[];
  updatedAt: string;
}

export interface DailyMenuConfig {
  dateLabel: string;
  subtitle: string;
  note: string;
}

export interface BusinessInfo {
  name: string;
  tagline: string;
  address: string;
  city: string;
  mapsQuery: string;
  hoursPrimary: string;
  hoursSecondary: string;
  phone: string;
  instagram: string;
  paymentMethods: string;
  logoPath: string;
  defaultDishImage: string;
}

export interface MenuData {
  businessInfo: BusinessInfo;
  dailyMenuConfig: DailyMenuConfig;
  categories: MenuCategory[];
  items: MenuItem[];
}
