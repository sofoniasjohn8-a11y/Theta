export type Role = 'INSTRUCTOR' | 'TEAM';

export interface Worker {
  id: string;
  email: string;
  role: Role;
  team_id?: string | null;
  active?: boolean;
}

export interface Team {
  id: string;
  name: string;
  createdAt?: string;
}

export type AccidentStatus = 'PENDING' | 'ACKNOWLEDGED' | 'ASSIGNED' | 'RESOLVED';

export interface Accident {
  id: string;
  deviceId: string;
  latitude: number;
  longitude: number;
  status: AccidentStatus;
  severity?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  assignedTeams?: string[];
  assignedTeamId?: string | null;
  assignments?: { team_id: string; team_name: string; assigned_at: string }[];
}

export interface AccidentReport {
  id: string;
  accidentId: string;
  workerId: string;
  reportText: string;
  resolved: boolean;
  createdAt: string;
}
