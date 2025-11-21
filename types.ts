export enum UserRole {
  TECHNICIAN = 'Técnico',
  COORDINATOR = 'Coordinador'
}

export enum CaseStatus {
  DRAFT = 'Borrador',
  PENDING_REVIEW = 'En Revisión',
  APPROVED = 'Aprobado',
  REJECTED = 'Rechazado'
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
}

export interface Indicio {
  id: string;
  expedienteId: string;
  description: string;
  color: string;
  size: string;
  weight: string;
  location: string;
  registeredBy: string; // Name of technician
  registeredAt: string; // ISO Date
}

export interface Expediente {
  id: string;
  caseNumber: string; // e.g., MP-2023-001
  description: string;
  createdAt: string;
  updatedAt: string;
  technicianId: string;
  technicianName: string;
  status: CaseStatus;
  rejectionReason?: string;
  indiciosCount: number;
}

// Types for statistical charts
export interface StatData {
  name: string;
  value: number;
}