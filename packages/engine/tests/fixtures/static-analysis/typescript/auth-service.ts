export interface UserProfile {
  id: string;
  name: string;
  email: string;
  roles: Role[];
}

export enum Role {
  Admin = 'ADMIN',
  Member = 'MEMBER',
  Guest = 'GUEST'
}

export type UserId = string;

export class AuthService {
  private activeUsers = new Map<UserId, UserProfile>();

  constructor(private readonly tokenSecret: string) {}

  public async authenticate(token: string): Promise<UserProfile | null> {
    const decoded = this.verifyToken(token);
    if (!decoded) {
      return null;
    }
    return this.getUser(decoded.id);
  }

  private verifyToken(token: string): { id: string } | null {
    if (!token) return null;
    return { id: 'usr-123' };
  }

  public getUser(id: UserId): UserProfile | null {
    return this.activeUsers.get(id) ?? null;
  }
}
