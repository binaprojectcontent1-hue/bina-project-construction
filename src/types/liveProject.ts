export type LiveProjectCategory =
  | 'Konstruksi'
  | 'Renovasi'
  | 'Interior'
  | 'Desain'
  | 'Arsitektur'
  | (string & {});

export interface LiveProject {
  id: string;
  title: string;
  area_name: string;
  category: LiveProjectCategory;
  stage: string;
  progress: number;
  lat: number;
  lng: number;
  image_url?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}
