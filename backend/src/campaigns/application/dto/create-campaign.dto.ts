export interface CreateCampaignDto {
  title: string;
  description: string;
  category: string;
  targetAmount: number;
  creatorId: string;
  deadline: string | Date;
  coverImage?: string;
  location?: string;
}
