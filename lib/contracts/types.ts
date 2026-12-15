export const DOCTOR_KEYS = ["nadia", "kashif", "amna"] as const;
export type DoctorKey = (typeof DOCTOR_KEYS)[number];

export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const USER_ROLES = ["PATIENT", "RECEPTION"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const APPOINTMENT_STATUSES = ["BOOKED", "CANCELLED"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const PROPOSAL_ACTIONS = ["BOOK", "RESCHEDULE", "CANCEL"] as const;
export type ProposalAction = (typeof PROPOSAL_ACTIONS)[number];

export const PROPOSAL_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "CANCELLED",
  "EXPIRED",
  "FAILED",
] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const CHANGE_ACTIONS = ["BOOKED", "RESCHEDULED", "CANCELLED"] as const;
export type ChangeAction = (typeof CHANGE_ACTIONS)[number];

export const CHAT_ROLES = ["user", "assistant"] as const;
export type ChatRole = (typeof CHAT_ROLES)[number];

export type ClinicDate = string;
export type ClinicTime = string;
export type IsoTimestamp = string;

export interface Doctor {
  id: string;
  key: DoctorKey;
  name: string;
  speciality: string;
  workingDays: Weekday[];
  startTime: ClinicTime;
  endTime: ClinicTime;
}

export interface Slot {
  doctorKey: DoctorKey;
  date: ClinicDate;
  time: ClinicTime;
}

export interface UserSummary {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface Appointment {
  id: string;
  doctorId: string;
  patientId: string;
  start: IsoTimestamp;
  status: AppointmentStatus;
  reason: string | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export interface Proposal {
  id: string;
  patientId: string;
  action: ProposalAction;
  appointmentId: string | null;
  doctorId: string;
  oldStart: IsoTimestamp | null;
  newStart: IsoTimestamp | null;
  status: ProposalStatus;
  expiresAt: IsoTimestamp;
  createdAt: IsoTimestamp;
}

export interface ChatTurn {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: IsoTimestamp;
}

export interface ChangeLog {
  id: string;
  appointmentId: string;
  action: ChangeAction;
  oldStart: IsoTimestamp | null;
  newStart: IsoTimestamp | null;
  byUserId: string;
  at: IsoTimestamp;
}

export type PatientAppointment = Appointment & {
  doctor: Doctor;
};

export type ReceptionAppointment = Appointment & {
  doctor: Doctor;
  patient: Pick<UserSummary, "id" | "name">;
  history: ChangeLog[];
};
