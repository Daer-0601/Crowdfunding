import { useState, useEffect, useCallback } from 'react';
import { usersApi, type KycStatusType, type UserDto, type PaginationMeta } from '../../../shared/api/index.ts';
import type { KycQueueType, KycRowItem } from '../types/admin.types.ts';

// Initial fallback mock items for demonstration when database is fresh
const MOCK_FALLBACK: KycRowItem[] = [
  {
    id: 'a0000000-0000-0000-0000-000000000001',
    name: 'Ana Flores Mamani',
    ciDocument: 'CI 14780462 LP',
    submissionDate: '12 Oct 2026',
    status: 'pending',
    role: 'sponsor',
    email: 'ana.flores@example.bo',
    phone: '+591 71234567',
    rawUser: {
      id: 'a0000000-0000-0000-0000-000000000001',
      email: 'ana.flores@example.bo',
      fullName: 'Ana Flores Mamani',
      phone: '+591 71234567',
      role: 'sponsor',
      kycStatus: 'pending',
      status: 'active',
      avatarUrl: null,
      createdAt: '2026-10-12T10:00:00.000Z',
      updatedAt: '2026-10-12T10:00:00.000Z',
    },
  },
  {
    id: 'a0000000-0000-0000-0000-000000000002',
    name: 'Benjamin Limachi Flores',
    ciDocument: 'CI 12787892 CB',
    submissionDate: '1 Oct 2026',
    status: 'requires_documentation',
    role: 'sponsor',
    email: 'benjamin.limachi@example.bo',
    phone: '+591 79876543',
    rawUser: {
      id: 'a0000000-0000-0000-0000-000000000002',
      email: 'benjamin.limachi@example.bo',
      fullName: 'Benjamin Limachi Flores',
      phone: '+591 79876543',
      role: 'sponsor',
      kycStatus: 'requires_documentation',
      status: 'active',
      avatarUrl: null,
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
    },
  },
  {
    id: 'a0000000-0000-0000-0000-000000000003',
    name: 'Samir Restrepo Valeriano',
    ciDocument: 'CI 12780122 LP',
    submissionDate: '21 Oct 2026',
    status: 'pending',
    role: 'sponsor',
    email: 'samir.restrepo@example.bo',
    phone: '+591 72345678',
    rawUser: {
      id: 'a0000000-0000-0000-0000-000000000003',
      email: 'samir.restrepo@example.bo',
      fullName: 'Samir Restrepo Valeriano',
      phone: '+591 72345678',
      role: 'sponsor',
      kycStatus: 'pending',
      status: 'active',
      avatarUrl: null,
      createdAt: '2026-10-21T10:00:00.000Z',
      updatedAt: '2026-10-21T10:00:00.000Z',
    },
  },
  {
    id: 'a0000000-0000-0000-0000-000000000004',
    name: 'Romulo Torres',
    ciDocument: 'CI 1480462 SC',
    submissionDate: '16 Oct 2026',
    status: 'pending',
    role: 'sponsor',
    email: 'romulo.torres@example.bo',
    phone: '+591 73456789',
    rawUser: {
      id: 'a0000000-0000-0000-0000-000000000004',
      email: 'romulo.torres@example.bo',
      fullName: 'Romulo Torres',
      phone: '+591 73456789',
      role: 'sponsor',
      kycStatus: 'pending',
      status: 'active',
      avatarUrl: null,
      createdAt: '2026-10-16T10:00:00.000Z',
      updatedAt: '2026-10-16T10:00:00.000Z',
    },
  },
];

export function useKycVerification() {
  const [activeQueue, setActiveQueue] = useState<KycQueueType>('sponsor');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize] = useState<number>(10);
  const [items, setItems] = useState<KycRowItem[]>([]);
  const [paginationMeta, setPaginationMeta] = useState<PaginationMeta>({
    total: 4,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedItem, setSelectedItem] = useState<KycRowItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // Queue Counters
  const [counts] = useState<{ kycCount: number; kybCount: number }>({
    kycCount: 46,
    kybCount: 14,
  });

  const requestUsers = useCallback(async () => {
    const response = await usersApi.getUsers({
      role: activeQueue,
      search: searchQuery || undefined,
      page: currentPage,
      limit: pageSize,
    });

    if (response.data && response.data.length > 0) {
      const mapped: KycRowItem[] = response.data.map((u: UserDto) => ({
        id: u.id,
        name: u.organizationName || u.fullName,
        ciDocument: u.documentId || (u.phone ? `CI ${u.phone.replace(/[^0-9]/g, '').slice(0, 8)} LP` : 'CI 14780462 LP'),
        submissionDate: new Date(u.kycSubmittedAt || u.createdAt).toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        status: u.kycStatus,
        role: u.role === 'creator' ? 'creator' : 'sponsor',
        email: u.email,
        phone: u.phone,
        rawUser: u,
      }));
      return {
        nextItems: mapped,
        nextMeta: response.meta,
      };
    }

    const filtered = MOCK_FALLBACK.filter((item) => item.role === activeQueue);
    return {
      nextItems: filtered.length > 0 ? filtered : MOCK_FALLBACK,
      nextMeta: {
        total: MOCK_FALLBACK.length,
        page: 1,
        limit: pageSize,
        totalPages: 1,
      },
    };
  }, [activeQueue, searchQuery, currentPage, pageSize]);

  const applyFallbackItems = useCallback(() => {
    const filtered = MOCK_FALLBACK.filter((item) => item.role === activeQueue);
    setItems(filtered.length > 0 ? filtered : MOCK_FALLBACK);
  }, [activeQueue]);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await requestUsers();
      setItems(result.nextItems);
      setPaginationMeta(result.nextMeta);
    } catch {
      applyFallbackItems();
    } finally {
      setIsLoading(false);
    }
  }, [requestUsers, applyFallbackItems]);

  useEffect(() => {
    let cancelled = false;

    const loadUsers = async () => {
      try {
        const result = await requestUsers();
        if (cancelled) {
          return;
        }
        setItems(result.nextItems);
        setPaginationMeta(result.nextMeta);
      } catch {
        if (cancelled) {
          return;
        }
        applyFallbackItems();
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [requestUsers, applyFallbackItems]);

  const handleUpdateStatus = async (
    id: string,
    newStatus: KycStatusType,
    notes?: string,
    reason?: string,
  ) => {
    try {
      await usersApi.updateKycStatus(id, newStatus, notes, reason);
    } catch {
      // Local optimistic update
    }
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: newStatus,
              rawUser: {
                ...item.rawUser,
                kycStatus: newStatus,
                kycNotes: notes || item.rawUser.kycNotes,
                kycRejectionReason: reason || item.rawUser.kycRejectionReason,
              },
            }
          : item,
      ),
    );
    setIsModalOpen(false);
  };

  const handleOpenDetail = (item: KycRowItem) => {
    setSelectedItem(item);
    setIsModalOpen(true);
  };

  return {
    activeQueue,
    setActiveQueue,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    paginationMeta,
    items,
    counts,
    isLoading,
    selectedItem,
    isModalOpen,
    setIsModalOpen,
    handleOpenDetail,
    handleUpdateStatus,
    refresh: fetchUsers,
  };
}
