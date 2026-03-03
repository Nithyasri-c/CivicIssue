import { Request } from 'express';

export interface RequestWithUser extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
    role: string;
    points?: number;
    level?: number;
    issuesReported?: number;
    issuesResolved?: number;
  };
}
