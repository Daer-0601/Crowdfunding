import { useState, useEffect, useCallback } from 'react';
import { usersApi, type UserDto, type PaginationMeta } from '../../../shared/api/index.ts';

export function useUsersManagement() {
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [selectedKycStatus, setSelectedKycStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize] = useState<number>(10);
  const [users, setUsers] = useState<UserDto[]>([]);
  const [paginationMeta, setPaginationMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<UserDto | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await usersApi.getUsers({
        role: selectedRole !== 'all' ? selectedRole : undefined,
        kycStatus: selectedKycStatus !== 'all' ? selectedKycStatus : undefined,
        search: searchQuery || undefined,
        page: currentPage,
        limit: pageSize,
      });

      if (response.data) {
        setUsers(response.data);
        setPaginationMeta(response.meta);
      }
    } catch {
      // Graceful error state
    } finally {
      setIsLoading(false);
    }
  }, [selectedRole, selectedKycStatus, searchQuery, currentPage, pageSize]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleOpenUserDetail = (user: UserDto) => {
    setSelectedUser(user);
    setIsDetailModalOpen(true);
  };

  return {
    selectedRole,
    setSelectedRole,
    selectedKycStatus,
    setSelectedKycStatus,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    paginationMeta,
    users,
    isLoading,
    selectedUser,
    isDetailModalOpen,
    setIsDetailModalOpen,
    handleOpenUserDetail,
    refresh: fetchUsers,
  };
}
