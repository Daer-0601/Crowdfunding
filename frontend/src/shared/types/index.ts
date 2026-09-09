export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export type UserRole = 'guest' | 'creator' | 'sponsor' | 'admin';

export interface UserProfile extends BaseEntity {
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface EcoProjectSummary extends BaseEntity {
  title: string;
  slug: string;
  description: string;
  category: 'reforestacion' | 'energia-renovable' | 'conservacion' | 'reciclaje' | 'agricultura-sostenible';
  targetAmount: number;
  currentAmount: number;
  backersCount: number;
  deadline: string;
  coverImage: string;
  location: string;
  creatorName: string;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}
