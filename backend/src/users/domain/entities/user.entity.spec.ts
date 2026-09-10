import { User } from './user.entity';
import { UserRole } from '../value-objects/user-role.vo';
import { KycStatus } from '../value-objects/kyc-status.vo';

describe('User Domain Entity', () => {
  it('should create a valid user with default SPONSOR role and PENDING kyc status', () => {
    const user = User.create({
      email: 'juan.perez@example.com',
      passwordHash: '$2b$10$hashedPasswordHere',
      fullName: 'Juan Pérez',
      phone: '+591 70012345',
    });

    expect(user.getId()).toBeDefined();
    expect(user.getEmail()).toBe('juan.perez@example.com');
    expect(user.getRole().isSponsor()).toBe(true);
    expect(user.getKycStatus().isPending()).toBe(true);
    expect(user.getStatus()).toBe('active');
  });

  it('should throw error when email format is invalid', () => {
    expect(() => {
      User.create({
        email: 'invalid-email-string',
        passwordHash: 'hashed',
        fullName: 'Juan Pérez',
      });
    }).toThrow('no tiene un formato válido');
  });

  it('should allow updating KYC status to verified', () => {
    const user = User.create({
      email: 'creador@brotar.org',
      passwordHash: 'hashed',
      fullName: 'Fundación RIOVERDE',
      role: UserRole.CREATOR,
    });

    expect(user.isVerified()).toBe(false);
    user.updateKycStatus(KycStatus.VERIFIED);
    expect(user.isVerified()).toBe(true);
    expect(user.getKycStatus().isVerified()).toBe(true);
  });
});
