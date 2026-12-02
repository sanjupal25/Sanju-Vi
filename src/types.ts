export type PortfolioCategory =
  | 'Graphic Design'
  | 'Photography'
  | 'Cinematography'
  | 'Wedding'
  | 'Video Editing'
  | 'Commercial Projects';

export const PORTFOLIO_CATEGORIES: PortfolioCategory[] = [
  'Graphic Design',
  'Photography',
  'Cinematography',
  'Wedding',
  'Video Editing',
  'Commercial Projects',
];

export type ServiceTitle =
  | 'Graphic Design'
  | 'Photography'
  | 'Cinematography'
  | 'Wedding Photography & Videography'
  | 'Video Editing'
  | 'Commercial Advertising'
  | 'Social Media Creative Design'
  | 'Branding & Print Design';

export interface ServiceItem {
  id: string;
  number: string;
  title: ServiceTitle;
  description: string;
  targetCategory: PortfolioCategory;
  imageUrl?: string;
  svgVariant?: 'social' | 'branding';
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: PortfolioCategory;
  description: string;
  imageUrl: string;
  year: string;
  client?: string;
  isSample?: boolean;
  createdAt: string;
}

export type ShowreelMode = 'sample' | 'youtube' | 'video';

export interface ShowreelConfig {
  mode: ShowreelMode;
  title: string;
  description: string;
  youtubeUrl: string;
  videoUrl: string;
  posterUrl: string;
  updatedAt: string;
}

export interface StudioSettings {
  instagramHandle: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  createdAt: string;
  emailSent: boolean;
}

export interface StudioPublicPayload {
  portfolio: PortfolioItem[];
  showreel: ShowreelConfig;
  settings: StudioSettings;
}

export interface AuthStatusPayload {
  needsSetup: boolean;
  usesEnvPasscode: boolean;
  authenticated: boolean;
}
