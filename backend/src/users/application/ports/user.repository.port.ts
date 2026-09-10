import { User } from '../../domain/entities/user.entity';

export const USER_REPOSITORY_PORT = Symbol('USER_REPOSITORY_PORT');

export interface UserFilterCriteria {
  role?: string;
  kycStatus?: string;
  search?: string;
}

export interface UserRepositoryPort {
  save(user: User): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findAll(criteria?: UserFilterCriteria): Promise<User[]>;
  update(user: User): Promise<User>;
  delete(id: string): Promise<void>;
}
