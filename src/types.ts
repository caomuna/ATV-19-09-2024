export interface PublicUser {
  id: number;
  name: string;
  email: string;
  username: string;
  created_at: string;
}

export interface AuthenticatedRequest extends Express.Request {
  user?: PublicUser;
  sessionId?: string;
}
