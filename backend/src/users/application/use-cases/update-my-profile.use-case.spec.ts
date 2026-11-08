import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UpdateMyProfileUseCase } from './update-my-profile.use-case';
import { BcryptPasswordHasher } from '../../infrastructure/adapters/bcrypt-password-hasher';

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

describe('UpdateMyProfileUseCase password security', () => {
  const hasher = new BcryptPasswordHasher();
  let temporaryHash: string;

  beforeAll(async () => {
    temporaryHash = await hasher.hash('TempPass1!');
  });

  function buildPrisma(options?: {
    passwordHash?: string;
    forceFlag?: boolean;
    failUpdate?: boolean;
  }) {
    const state = {
      password_hash: options?.passwordHash ?? temporaryHash,
      forceFlag: options?.forceFlag ?? true,
      tokenVersion: 0,
    };

    const prisma: {
      users: {
        findUnique: jest.Mock;
        update: jest.Mock;
      };
      user_must_change_password: {
        findUnique: jest.Mock;
        deleteMany: jest.Mock;
      };
      user_token_version: {
        findUnique: jest.Mock;
        create: jest.Mock;
        update: jest.Mock;
      };
      $transaction: (work: (tx: unknown) => Promise<void>) => Promise<void>;
    } = {
      users: {
        findUnique: jest.fn(async () => ({
          id: userId,
          password_hash: state.password_hash,
        })),
        update: jest.fn(async ({ data }: { data: { password_hash?: string } }) => {
          if (options?.failUpdate) {
            throw new Error('db write failed');
          }
          if (data.password_hash) {
            state.password_hash = data.password_hash;
          }
          return { id: userId };
        }),
      },
      user_must_change_password: {
        findUnique: jest.fn(async () =>
          state.forceFlag ? { user_id: userId } : null,
        ),
        deleteMany: jest.fn(async () => {
          state.forceFlag = false;
          return { count: 1 };
        }),
      },
      user_token_version: {
        findUnique: jest.fn(async () =>
          state.tokenVersion > 0
            ? { user_id: userId, version: state.tokenVersion }
            : null,
        ),
        create: jest.fn(async () => {
          state.tokenVersion = 1;
          return { user_id: userId, version: 1 };
        }),
        update: jest.fn(async () => {
          state.tokenVersion += 1;
          return { user_id: userId, version: state.tokenVersion };
        }),
      },
      $transaction: async (work: (tx: unknown) => Promise<void>) => work(prisma),
    };

    return { prisma, state };
  }

  function buildUseCase(prisma: unknown) {
    const ownerDto = {
      id: userId,
      email: 'user@example.test',
      mustChangePassword: false,
    };
    const getUserByIdUseCase = {
      executeForOwner: jest.fn(async () => ownerDto),
    };
    const domainUser = {
      getId: () => userId,
      getEmail: () => 'user@example.test',
      getRole: () => ({ getValue: () => 'sponsor' }),
      getKycStatus: () => ({ getValue: () => 'pending' }),
      getTokenVersion: () => 1,
    };
    const userRepository = {
      findById: jest.fn(async () => domainUser),
    };
    const tokenService = {
      generateTokens: jest.fn(async () => ({ accessToken: 'new.jwt.token' })),
    };

    const useCase = new UpdateMyProfileUseCase(
      prisma as never,
      getUserByIdUseCase as never,
      hasher,
      userRepository as never,
      tokenService as never,
    );

    return { useCase, getUserByIdUseCase, tokenService, userRepository };
  }

  it('rejects reusing the temporary password while mustChangePassword is active', async () => {
    const { prisma, state } = buildPrisma({ forceFlag: true });
    const { useCase } = buildUseCase(prisma);

    await expect(
      useCase.execute(userId, { newPassword: 'TempPass1!' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(state.forceFlag).toBe(true);
    expect(prisma.users.update).not.toHaveBeenCalled();
  });

  it('accepts a new password, clears the flag, bumps token version and returns accessToken', async () => {
    const { prisma, state } = buildPrisma({ forceFlag: true });
    const { useCase, tokenService } = buildUseCase(prisma);

    const result = await useCase.execute(userId, {
      newPassword: 'BrandNewPass9!',
    });

    expect(state.forceFlag).toBe(false);
    expect(state.tokenVersion).toBe(1);
    expect(result.accessToken).toBe('new.jwt.token');
    expect(tokenService.generateTokens).toHaveBeenCalled();
    expect(await hasher.compare('BrandNewPass9!', state.password_hash)).toBe(
      true,
    );
  });

  it('rejects an invalid short password and keeps mustChangePassword', async () => {
    const { prisma, state } = buildPrisma({ forceFlag: true });
    const { useCase } = buildUseCase(prisma);

    await expect(
      useCase.execute(userId, { newPassword: 'short' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(state.forceFlag).toBe(true);
  });

  it('keeps mustChangePassword when the database update fails', async () => {
    const { prisma, state } = buildPrisma({ forceFlag: true, failUpdate: true });
    const { useCase } = buildUseCase(prisma);

    await expect(
      useCase.execute(userId, { newPassword: 'BrandNewPass9!' }),
    ).rejects.toThrow('db write failed');
    expect(state.forceFlag).toBe(true);
    expect(state.tokenVersion).toBe(0);
  });

  it('requires current password for a normal password change', async () => {
    const currentHash = await hasher.hash('CurrentPass1!');
    const { prisma } = buildPrisma({
      forceFlag: false,
      passwordHash: currentHash,
    });
    const { useCase } = buildUseCase(prisma);

    await expect(
      useCase.execute(userId, { newPassword: 'AnotherPass2!' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    const result = await useCase.execute(userId, {
      currentPassword: 'CurrentPass1!',
      newPassword: 'AnotherPass2!',
    });
    expect(result.accessToken).toBe('new.jwt.token');
  });

  it('rejects when the user does not exist', async () => {
    const { prisma } = buildPrisma();
    prisma.users.findUnique = jest.fn(async () => null);
    const { useCase } = buildUseCase(prisma);

    await expect(
      useCase.execute(userId, { newPassword: 'BrandNewPass9!' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('requires a new password while mustChangePassword is active', async () => {
    const { prisma, state } = buildPrisma({ forceFlag: true });
    const { useCase } = buildUseCase(prisma);

    await expect(
      useCase.execute(userId, { fullName: 'Solo Nombre' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(state.forceFlag).toBe(true);
  });
});
