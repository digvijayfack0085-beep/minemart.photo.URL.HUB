import type { ImageAsset } from '../types/media';

export type AuthStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Gallery: { folderId?: string } | undefined;
  Upload: undefined;
  Folders: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  ImageDetail: { asset: ImageAsset };
};
