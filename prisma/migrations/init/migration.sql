CREATE TYPE "UserRole" AS ENUM ('PATIENT', 'RECEPTION');
CREATE TYPE "DoctorKey" AS ENUM ('nadia', 'kashif', 'amna');
CREATE TYPE "AppointmentStatus" AS ENUM ('BOOKED', 'CANCELLED');
CREATE TYPE "ProposalAction" AS ENUM ('BOOK', 'RESCHEDULE', 'CANCEL');
CREATE TYPE "ProposalStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED', 'FAILED');
CREATE TYPE "ChatRole" AS ENUM ('user', 'assistant');
CREATE TYPE "ChangeAction" AS ENUM ('BOOKED', 'RESCHEDULED', 'CANCELLED');

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "role" "UserRole" NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Doctor" (
  "id" TEXT NOT NULL,
  "key" "DoctorKey" NOT NULL,
  "name" TEXT NOT NULL,
  "speciality" TEXT NOT NULL,
  "workingDays" INTEGER[] NOT NULL,
  "startTime" VARCHAR(5) NOT NULL,
  "endTime" VARCHAR(5) NOT NULL,
  CONSTRAINT "Doctor_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Appointment" (
  "id" TEXT NOT NULL,
  "doctorId" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "start" TIMESTAMPTZ(3) NOT NULL,
  "status" "AppointmentStatus" NOT NULL DEFAULT 'BOOKED',
  "reason" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Proposal" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "action" "ProposalAction" NOT NULL,
  "appointmentId" TEXT,
  "doctorId" TEXT NOT NULL,
  "newStart" TIMESTAMPTZ(3),
  "status" "ProposalStatus" NOT NULL DEFAULT 'PENDING',
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Proposal_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ChatTurn" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "role" "ChatRole" NOT NULL,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChatTurn_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ChangeLog" (
  "id" TEXT NOT NULL,
  "appointmentId" TEXT NOT NULL,
  "action" "ChangeAction" NOT NULL,
  "oldStart" TIMESTAMPTZ(3),
  "newStart" TIMESTAMPTZ(3),
  "byUserId" TEXT NOT NULL,
  "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChangeLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Doctor_key_key" ON "Doctor"("key");
CREATE INDEX "Appointment_doctorId_idx" ON "Appointment"("doctorId");
CREATE INDEX "Appointment_patientId_idx" ON "Appointment"("patientId");
CREATE INDEX "Proposal_patientId_idx" ON "Proposal"("patientId");
CREATE INDEX "Proposal_expiresAt_idx" ON "Proposal"("expiresAt");
CREATE INDEX "ChatTurn_patientId_createdAt_idx" ON "ChatTurn"("patientId", "createdAt");
CREATE INDEX "ChangeLog_appointmentId_idx" ON "ChangeLog"("appointmentId");
CREATE INDEX "ChangeLog_byUserId_idx" ON "ChangeLog"("byUserId");

CREATE UNIQUE INDEX "Appointment_doctorId_start_booked_key"
  ON "Appointment"("doctorId", "start")
  WHERE "status" = 'BOOKED';

ALTER TABLE "Appointment"
  ADD CONSTRAINT "Appointment_doctorId_fkey"
  FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appointment"
  ADD CONSTRAINT "Appointment_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Proposal"
  ADD CONSTRAINT "Proposal_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Proposal"
  ADD CONSTRAINT "Proposal_appointmentId_fkey"
  FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Proposal"
  ADD CONSTRAINT "Proposal_doctorId_fkey"
  FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ChatTurn"
  ADD CONSTRAINT "ChatTurn_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChangeLog"
  ADD CONSTRAINT "ChangeLog_appointmentId_fkey"
  FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChangeLog"
  ADD CONSTRAINT "ChangeLog_byUserId_fkey"
  FOREIGN KEY ("byUserId") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
