export interface CampaignResponseDto {
  id: string;
  title: string;
  description: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  creatorId: string;
  status: string;
  deadline: string;
  progressPercentage: number;
  coverImage: string | null;
  location: string | null;
  createdAt: string;
  updatedAt: string;
}
