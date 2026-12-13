// API type module: defines the shared structures for mock responses, user records, pagination info and the user paging result.
export interface ApiResponse {
  status: number;
  body: string;
}

export interface UserRecord {
  id: number;
  name: string;
  role: string;
  active: boolean;
}

export interface PageInfo {
  page: number;
  size: number;
  total: number;
}

export interface UserPage {
  users: UserRecord[];
  page: PageInfo;
}
