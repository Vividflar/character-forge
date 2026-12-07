import type { Request } from 'express';

// Shape of req.user as returned by JwtStrategy.validate()
export interface JwtUser {
  userId: number;
}

export interface AuthenticatedRequest extends Request {
  user: JwtUser;
}
