import "dotenv/config";
import { hash } from "bcryptjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { PrismaClient } from "../app/generated/prisma/client";
import { config } from "../lib/config";
import {
  addCalendarDays,
  clinicDateTimeToUtc,
} from "../lib/clinic/time";

const doctors = [
  {
    id: "doctor-nadia",
    key: "nadia" as const,
    name: "Dr. Nadia Rehman",
    speciality: "General Physician",
    workingDays: [1, 2, 3, 4, 5],
    startTime: "10:00",
    endTime: "13:00",
  },
  {
    id: "doctor-kashif",
    key: "kashif" as const,
    name: "Dr. Kashif Mir",
    speciality: "Dentist",
    workingDays: [1, 3, 5],
    startTime: "15:00",
    endTime: "18:00",
  },
  {
    id: "doctor-amna",
    key: "amna" as const,
    name: "Dr. Amna Farooq",
    speciality: "Paediatrician",
    workingDays: [2, 4],
    startTime: "11:00",
    endTime: "14:00",
  },
];

const patients = [
  {
    id: "user-reception",
    email: "reception@shifacare.example",
    name: "Reception",
    role: "RECEPTION" as const,
  },
  {
    id: "user-bilal",
    email: "bilal@shifacare.example",
    name: "Bilal Hassan",
    role: "PATIENT" as const,
  },
  {
    id: "user-usama",
    email: "usama@shifacare.example",
    name: "Usama Tariq",
    role: "PATIENT" as const,
  },
  {
    id: "user-rabia",
    email: "rabia@shifacare.example",
    name: "Rabia Anwar",
    role: "PATIENT" as const,
  },
  {
    id: "user-hira",
    email: "hira@shifacare.example",
    name: "Hira Siddiqui",
    role: "PATIENT" as const,
  },
];

export async function seedDemoData(prisma: PrismaClient): Promise<void> {
  const demoPassword = process.env.DEMO_PASSWORD;
  if (!demoPassword) {
    throw new Error("DEMO_PASSWORD must be set before seeding demo users.");
  }
  const passwordHash = await hash(demoPassword, 12);

  await prisma.$transaction(async (transaction) => {
    for (const doctor of doctors) {
      await transaction.doctor.upsert({
        where: { key: doctor.key },
        create: doctor,
        update: doctor,
      });
    }

    for (const patient of patients) {
      await transaction.user.upsert({
        where: { email: patient.email },
        create: { ...patient, passwordHash },
        update: { ...patient, passwordHash },
      });
    }

    const appointments = [
      {
        id: "appointment-bilal-nadia",
        doctorId: "doctor-nadia",
        patientId: "user-bilal",
        start: clinicDateTimeToUtc(
          addCalendarDays(config.clinicToday, 2),
          "11:00",
        ),
      },
      {
        id: "appointment-usama-kashif",
        doctorId: "doctor-kashif",
        patientId: "user-usama",
        start: clinicDateTimeToUtc(
          addCalendarDays(config.clinicToday, 1),
          "16:00",
        ),
      },
      {
        id: "appointment-rabia-amna",
        doctorId: "doctor-amna",
        patientId: "user-rabia",
        start: clinicDateTimeToUtc(
          addCalendarDays(config.clinicToday, 2),
          "11:00",
        ),
      },
    ];

    for (const appointment of appointments) {
      await transaction.appointment.upsert({
        where: { id: appointment.id },
        create: appointment,
        update: {
          ...appointment,
          status: "BOOKED",
          reason: null,
        },
      });
    }
  });
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    await seedDemoData(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

const isDirectExecution =
  process.argv[1] !== undefined &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (isDirectExecution) {
  main().catch((error: unknown) => {
    console.error("Failed to seed clinic demo data:", error);
    process.exitCode = 1;
  });
}
