import type { KycStatusType, UserDto } from '../../../shared/api/usersApi.ts';

export type KycQueueType = 'sponsor' | 'creator';

export interface KycRowItem {
  id: string;
  name: string;
  ciDocument: string;
  submissionDate: string;
  status: KycStatusType;
  role: 'sponsor' | 'creator';
  email: string;
  phone?: string | null;
  rawUser: UserDto;
}
