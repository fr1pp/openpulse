import { sql, eq } from 'drizzle-orm'
import { initDb, getDb } from './connection.js'
import { patients, healthcarePros } from './schema.js'
import type { InsertPatient, InsertHealthcarePro } from './schema.js'
import { config } from '../lib/config.js'

// 9 patients spanning a universal demographic range
const SEED_PATIENTS: InsertPatient[] = [
  {
    firstName: 'Priya',
    lastName: 'Sharma',
    dateOfBirth: '1994-07-11',
    gender: 'female',
    accessCode: 'PS32',
    qrCodeData: '/portal/login?code=PS32',
    primaryCondition: 'Gestational hypertension',
    notes: 'Elevated BP during third trimester, otherwise healthy baseline',
  },
  {
    firstName: 'Marcus',
    lastName: 'Williams',
    dateOfBirth: '1988-03-25',
    gender: 'male',
    accessCode: 'MW38',
    qrCodeData: '/portal/login?code=MW38',
    primaryCondition: 'Asthma (moderate persistent)',
    notes: 'Lower SpO2 during exacerbations, otherwise athletic baseline',
  },
  {
    firstName: 'Sofia',
    lastName: 'Reyes',
    dateOfBirth: '1970-12-03',
    gender: 'female',
    accessCode: 'SR55',
    qrCodeData: '/portal/login?code=SR55',
    primaryCondition: 'Type 2 diabetes, early-stage CKD',
    notes: 'Closely monitored BP and glucose, mild fluid retention',
  },
  {
    firstName: 'James',
    lastName: "O'Brien",
    dateOfBirth: '1948-06-30',
    gender: 'male',
    accessCode: 'JO78',
    qrCodeData: '/portal/login?code=JO78',
    primaryCondition: 'Congestive heart failure (stable)',
    notes: 'Higher resting HR, slightly lower SpO2, closely monitored',
  },
  {
    firstName: 'Aisha',
    lastName: 'Okafor',
    dateOfBirth: '2001-09-18',
    gender: 'female',
    accessCode: 'AO25',
    qrCodeData: '/portal/login?code=AO25',
    primaryCondition: 'Sickle cell disease',
    notes: 'Periodic pain crises, lower baseline SpO2, elevated resting HR',
  },
  {
    firstName: 'Robert',
    lastName: 'Chen',
    dateOfBirth: '1955-08-22',
    gender: 'male',
    accessCode: 'RC71',
    qrCodeData: '/portal/login?code=RC71',
    primaryCondition: 'Post-CABG recovery, hyperlipidemia',
    notes: 'Recovering well, stable vitals, lipid management ongoing',
  },
  {
    firstName: 'Elena',
    lastName: 'Volkov',
    dateOfBirth: '1982-04-07',
    gender: 'female',
    accessCode: 'EV44',
    qrCodeData: '/portal/login?code=EV44',
    primaryCondition: 'Multiple sclerosis (relapsing-remitting)',
    notes: 'Baseline temperature slightly elevated during relapses, fatigue-related HR variability',
  },
  {
    firstName: 'Daniel',
    lastName: 'Nakamura',
    dateOfBirth: '1960-11-29',
    gender: 'male',
    accessCode: 'DN65',
    qrCodeData: '/portal/login?code=DN65',
    primaryCondition: 'Atrial fibrillation, hypertension',
    notes: 'Irregular heart rate baseline due to AF, elevated BP on medication',
  },
  {
    firstName: 'Liam',
    lastName: 'Torres',
    dateOfBirth: '2008-01-14',
    gender: 'male',
    accessCode: 'LT18',
    qrCodeData: '/portal/login?code=LT18',
    primaryCondition: 'Type 1 diabetes',
    notes: 'Adolescent patient, generally healthy vitals, glucose monitoring primary concern',
  },
]

// Two healthcare professionals: one admin, one regular pro
const SEED_HEALTHCARE_PROS: InsertHealthcarePro[] = [
  {
    email: 'admin@openpulse.dev',
    // bcrypt hash of 'password123' with cost factor 12
    passwordHash: '$2b$12$SPzxgOy7SKBajzkpqAODc.G6gQAaawNg3b1os4a4YIRQhreyoqAgm',
    firstName: 'Sarah',
    lastName: 'Mitchell',
    role: 'admin',
  },
  {
    email: 'nurse@openpulse.dev',
    // bcrypt hash of 'password123' with cost factor 12
    passwordHash: '$2b$12$SPzxgOy7SKBajzkpqAODc.G6gQAaawNg3b1os4a4YIRQhreyoqAgm',
    firstName: 'David',
    lastName: 'Park',
    role: 'pro',
  },
]

export async function seed() {
  const db = getDb()

  // Migrate any existing rows with legacy 'nurse' role to 'admin'
  // This ensures existing DBs work without deletion
  db.update(healthcarePros).set({ role: 'admin' }).where(eq(healthcarePros.role, 'nurse')).run()

  // Check if healthcare pros table already has data (idempotent)
  const existingPros = db.select({ count: sql<number>`COUNT(*)` }).from(healthcarePros).get()
  if (existingPros && existingPros.count > 0) {
    console.log(`Seed skipped: ${existingPros.count} healthcare pros already exist. If you need to re-seed, delete the DB file and restart.`)
  } else {
    // Insert both healthcare pros
    db.insert(healthcarePros).values(SEED_HEALTHCARE_PROS).run()
    console.log(`Seeded ${SEED_HEALTHCARE_PROS.length} healthcare professionals`)
  }

  // Check if patients table already has data (idempotent)
  const existingPatients = db.select({ count: sql<number>`COUNT(*)` }).from(patients).get()
  if (existingPatients && existingPatients.count > 0) {
    console.log(`Seed skipped: ${existingPatients.count} patients already exist`)
    return
  }

  // Insert all patients
  db.insert(patients).values(SEED_PATIENTS).run()
  console.log(`Seeded ${SEED_PATIENTS.length} patients`)
}

// Run directly as a script
const isDirectRun = process.argv[1]?.includes('seed')
if (isDirectRun) {
  initDb(config.dbPath)
  await seed()
  console.log('Seed complete')
}
