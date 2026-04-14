import 'dotenv/config'
import { PrismaClient } from '../generated'

const prisma = new PrismaClient()

async function seed() {
  console.log('🌱 Starting database seed...\n')

  // ─── Subscription Plans ────────────────────────────────────────
  await prisma.subscriptionPlan.createMany({
    skipDuplicates: true,
    data: [
      {
        code: 'FREE_TRIAL',
        name: 'Free Trial',
        priceMonthly: 0,
        maxAgents: 2,
        maxChannels: 1,
        maxContacts: 100,
        maxBroadcast: 0,
        aiCreditMonthly: 100,
        features: ['inbox', 'ai_basic'],
      },
      {
        code: 'STARTER',
        name: 'Starter',
        priceMonthly: 299_000,
        priceYearly: 2_990_000,
        maxAgents: 5,
        maxChannels: 3,
        maxContacts: 2_000,
        maxBroadcast: 1_000,
        storageGb: 5,
        aiCreditMonthly: 1_000,
        features: ['inbox', 'ai_full', 'commerce', 'crm_basic', 'broadcast'],
      },
      {
        code: 'GROWTH',
        name: 'Growth',
        priceMonthly: 599_000,
        priceYearly: 5_990_000,
        maxAgents: 15,
        maxChannels: 10,
        maxContacts: 10_000,
        maxBroadcast: 5_000,
        storageGb: 25,
        aiCreditMonthly: 5_000,
        features: ['inbox', 'ai_full', 'commerce', 'crm_full', 'broadcast', 'workflow', 'analytics'],
      },
      {
        code: 'SCALE',
        name: 'Scale',
        priceMonthly: 1_499_000,
        priceYearly: 14_990_000,
        maxAgents: 50,
        maxChannels: 30,
        maxContacts: 50_000,
        maxBroadcast: 20_000,
        maxBranches: 10,
        storageGb: 100,
        aiCreditMonthly: 20_000,
        features: ['inbox', 'ai_full', 'commerce', 'crm_full', 'broadcast', 'workflow', 'analytics', 'multi_branch', 'api_access'],
      },
      {
        code: 'ENTERPRISE',
        name: 'Enterprise',
        priceMonthly: 0, // custom
        priceYearly: 0,  // custom pricing
        aiCreditMonthly: 100_000,
        features: ['all', 'white_label', 'dedicated_support', 'sla', 'custom_ai'],
      },
    ],
  })
  console.log('  ✓ Subscription plans seeded')

  // ─── Super Admin (Internal) ──────────────────────────────────
  const adminEmail = 'admin@chatomni.com'
  const argon2 = await import('argon2')
  
  await prisma.admin.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: await argon2.hash('Admin@123'),
      name: 'Super Admin',
      isSuperAdmin: true,
    },
  })
  console.log('  ✓ Super Admin created (admin@chatomni.com)')

  // ─── Demo Tenant (untuk local dev) ────────────────────────────
  if (process.env.NODE_ENV === 'development') {
    // Bersihkan data lama agar tidak konflik dengan sistem Role baru
    const existingTenant = await prisma.tenant.findUnique({
      where: { slug: 'demo-store' },
    })

    if (existingTenant) {
      await prisma.user.deleteMany({ where: { tenantId: existingTenant.id } })
      await prisma.role.deleteMany({ where: { tenantId: existingTenant.id } })
      await prisma.tenant.delete({ where: { id: existingTenant.id } })
    }

    // 1. Create Tenant
    const demoTenant = await prisma.tenant.create({
      data: {
        name: 'Demo Store',
        slug: 'demo-store',
        email: 'owner@demo.com',
        storeName: 'Demo Store',
        status: 'ACTIVE',
        trialType: 'PREMIUM',
      },
    })

    // 2. Create Roles for the demo tenant
    const ownerRole = await prisma.role.create({
      data: {
        tenantId: demoTenant.id,
        name: 'Owner',
        description: 'Full administrative access',
        permissions: ['*'],
      },
    })

    const agentRole = await prisma.role.create({
      data: {
        tenantId: demoTenant.id,
        name: 'Agent',
        description: 'Standard support agent access',
        permissions: ['inbox.read', 'inbox.write', 'contact.read'],
      },
    })

    // 3. Create Users
    await prisma.user.create({
      data: {
        tenantId: demoTenant.id,
        email: 'owner@demo.com',
        passwordHash: await argon2.hash('Demo@123'),
        name: 'Demo Owner',
        roleId: ownerRole.id,
        isActive: true,
        emailVerifiedAt: new Date(),
      },
    })

    await prisma.user.create({
      data: {
        tenantId: demoTenant.id,
        email: 'agent@demo.com',
        passwordHash: await argon2.hash('Demo@123'),
        name: 'Demo Agent',
        roleId: agentRole.id,
        isActive: true,
        emailVerifiedAt: new Date(),
      },
    })

    console.log('\n  ✓ Demo tenant and roles refreshed:')
    console.log('    Tenant ID:', demoTenant.id)
    console.log('    Login (Admin): admin@chatomni.com / Admin@123')
    console.log('    Login (User):  owner@demo.com / Demo@123')
    console.log('    Agent:          agent@demo.com / Demo@123')
  }

  console.log('\n🌱 Seed completed!\n')
}

seed()
  .catch((error) => {
    console.error('\n❌ Seed failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
