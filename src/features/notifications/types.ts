export interface StoreNotification {
  id: number | string;
  type?: string;
  title?: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string | null;
}
