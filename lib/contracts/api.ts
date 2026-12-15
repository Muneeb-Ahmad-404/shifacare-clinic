import type { ErrorCode } from "./errors";
import type {
  Appointment,
  ClinicDate,
  Doctor,
  DoctorKey,
  PatientAppointment,
  Proposal,
  ReceptionAppointment,
  Slot,
  UserSummary,
} from "./types";

export interface ApiErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: UserSummary;
}

export type LogoutRequest = void;
export interface LogoutResponse {
  success: true;
}

export type MeRequest = void;
export interface MeResponse {
  user: UserSummary | null;
}

export type DoctorsRequest = void;
export interface DoctorsResponse {
  doctors: Doctor[];
}

export interface SlotsRequest {
  doctor: DoctorKey;
  date: ClinicDate;
}

export interface SlotsResponse {
  slots: Slot[];
}

export type MyAppointmentsRequest = void;
export interface MyAppointmentsResponse {
  appointments: PatientAppointment[];
}

export interface ChatRequest {
  message: string;
}

export interface ChatStatusEvent {
  type: "status";
  message: string;
}

export interface ChatFinalEvent {
  type: "final";
  reply: string;
  proposal?: Proposal;
}

export type ChatResponse = ChatStatusEvent | ChatFinalEvent;

export interface ConfirmProposalRequest {
  id: string;
}

export interface ConfirmProposalResponse {
  proposal: Proposal;
  appointment: Appointment;
}

export interface CancelProposalRequest {
  id: string;
}

export interface CancelProposalResponse {
  proposal: Proposal;
}

export interface AppointmentsRequest {
  doctor?: DoctorKey;
  date?: ClinicDate;
}

export interface AppointmentsResponse {
  appointments: ReceptionAppointment[];
}

export type ResetRequest = void;
export interface ResetResponse {
  success: true;
}
