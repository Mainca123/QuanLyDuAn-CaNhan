import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function isoAddDays(baseIso: string, offset: number): string {
  const d = new Date(baseIso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

async function main() {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  const hash = await bcrypt.hash('1234', 10);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      passwordHash: hash,
      name: 'Quản trị viên',
      phone: '0901 000 001',
      role: 'ADMIN',
      active: true,
    },
  });

  const user1 = await prisma.user.upsert({
    where: { username: 'user' },
    update: {},
    create: {
      username: 'user',
      passwordHash: hash,
      name: 'Anh Minh · Thầu An Phú',
      phone: '0901 000 002',
      role: 'CONTRACTOR',
      active: true,
    },
  });

  const user2 = await prisma.user.upsert({
    where: { username: 'thau2' },
    update: {},
    create: {
      username: 'thau2',
      passwordHash: hash,
      name: 'Chị Lan · Xây dựng Bắc Hà',
      phone: '0908 222 333',
      role: 'CONTRACTOR',
      active: true,
    },
  });

  const existingProjects = await prisma.project.count();
  if (existingProjects > 0) {
    console.log('Seed skipped: projects already exist.');
    return;
  }

  const u1Cats = await Promise.all(
    ['Vật tư', 'Vận chuyển', 'Thiết bị', 'Nhân công', 'Khác'].map((name) =>
      prisma.expenseCategory.create({ data: { ownerId: user1.id, name } })
    )
  );
  const u2Cats = await Promise.all(
    ['Vật tư thô', 'Thuê máy', 'Vận chuyển', 'Khác'].map((name) =>
      prisma.expenseCategory.create({ data: { ownerId: user2.id, name } })
    )
  );

  const u1Workers = await Promise.all(
    [
      ['Nguyễn Văn Hùng', 'Thợ xây'],
      ['Trần Minh Đức', 'Thợ điện'],
      ['Phạm Thị Hoa', 'Phụ hồ'],
      ['Lê Quốc Tuấn', 'Thợ mộc'],
      ['Bùi Văn Nam', 'Thợ xây'],
      ['Đỗ Văn Hải', 'Thợ sơn'],
    ].map(([name, role]) => prisma.worker.create({ data: { ownerId: user1.id, name, role } }))
  );
  const u2Workers = await Promise.all(
    [
      ['Vũ Văn Long', 'Thợ sắt'],
      ['Ngô Thị Mai', 'Phụ hồ'],
    ].map(([name, role]) => prisma.worker.create({ data: { ownerId: user2.id, name, role } }))
  );

  const p1 = await prisma.project.create({
    data: {
      ownerId: user1.id,
      name: 'Nhà phố An Phú',
      place: 'Hà Đông, Hà Nội',
      budget: BigInt(185000000),
      startDate: isoAddDays(today, -32),
      endDate: isoAddDays(today, 20),
      projectWorkers: { create: u1Workers.map((w) => ({ workerId: w.id })) },
    },
  });

  const p2 = await prisma.project.create({
    data: {
      ownerId: user1.id,
      name: 'Cải tạo căn hộ Green Park',
      place: 'Nam Từ Liêm, Hà Nội',
      budget: BigInt(78000000),
      startDate: isoAddDays(today, -19),
      endDate: isoAddDays(today, -2),
      projectWorkers: { create: u1Workers.slice(0, 3).map((w) => ({ workerId: w.id })) },
    },
  });

  const p3 = await prisma.project.create({
    data: {
      ownerId: user2.id,
      name: 'Kho vật tư Bắc Hà',
      place: 'Bắc Hà, Lào Cai',
      budget: BigInt(45000000),
      startDate: isoAddDays(today, -4),
      endDate: isoAddDays(today, 25),
      projectWorkers: { create: u2Workers.map((w) => ({ workerId: w.id })) },
    },
  });

  await prisma.ledgerEntry.createMany({
    data: [
      { ownerId: user1.id, projectId: p1.id, type: 'EXPENSE', title: 'Xi măng và cát xây', amount: BigInt(18750000), entryDate: isoAddDays(today, -1), categoryId: u1Cats[0].id, createdBy: user1.id },
      { ownerId: user1.id, projectId: p1.id, type: 'ADVANCE', amount: BigInt(3500000), entryDate: isoAddDays(today, -2), workerId: u1Workers[0].id, createdBy: user1.id },
      { ownerId: user1.id, projectId: p1.id, type: 'EXPENSE', title: 'Vận chuyển vật tư', amount: BigInt(2200000), entryDate: isoAddDays(today, -3), categoryId: u1Cats[1].id, createdBy: user1.id },
      { ownerId: user1.id, projectId: p1.id, type: 'OUTLAY', title: 'Mua ống nước và khớp nối', amount: BigInt(1275000), entryDate: isoAddDays(today, -1), categoryId: u1Cats[0].id, workerId: u1Workers[1].id, paidAt: '', createdBy: user1.id },
      { ownerId: user1.id, projectId: p1.id, type: 'OUTLAY', title: 'Mua đồ bảo hộ', amount: BigInt(850000), entryDate: isoAddDays(today, -4), categoryId: u1Cats[4].id, workerId: u1Workers[2].id, paidAt: isoAddDays(today, -2), createdBy: user1.id },
      { ownerId: user1.id, projectId: p2.id, type: 'EXPENSE', title: 'Gạch ốp bếp', amount: BigInt(6850000), entryDate: isoAddDays(today, -1), categoryId: u1Cats[0].id, createdBy: user1.id },
      { ownerId: user1.id, projectId: p2.id, type: 'ADVANCE', amount: BigInt(2000000), entryDate: isoAddDays(today, -2), workerId: u1Workers[1].id, createdBy: user1.id },
      { ownerId: user2.id, projectId: p3.id, type: 'EXPENSE', title: 'Thép hộp khung mái', amount: BigInt(9500000), entryDate: isoAddDays(today, -2), categoryId: u2Cats[0].id, createdBy: user2.id },
      { ownerId: user2.id, projectId: p3.id, type: 'OUTLAY', title: 'Mua que hàn và đá cắt', amount: BigInt(420000), entryDate: isoAddDays(today, -1), categoryId: u2Cats[0].id, workerId: u2Workers[0].id, paidAt: '', createdBy: user2.id },
    ],
  });

  await prisma.attendanceRecord.createMany({
    data: [
      { ownerId: user1.id, projectId: p1.id, workerId: u1Workers[0].id, workDate: today, units: 1, createdBy: user1.id },
      { ownerId: user1.id, projectId: p1.id, workerId: u1Workers[1].id, workDate: today, units: 0.5, createdBy: user1.id },
      { ownerId: user1.id, projectId: p1.id, workerId: u1Workers[2].id, workDate: today, units: 1, createdBy: user1.id },
      { ownerId: user1.id, projectId: p2.id, workerId: u1Workers[1].id, workDate: today, units: 1, note: 'Kiểm tra đường điện', createdBy: user1.id },
      { ownerId: user2.id, projectId: p3.id, workerId: u2Workers[0].id, workDate: today, units: 1, note: 'Dựng khung thép', createdBy: user2.id },
      { ownerId: user2.id, projectId: p3.id, workerId: u2Workers[1].id, workDate: today, units: 1, createdBy: user2.id },
    ],
  });

  console.log(`Seed completed: admin=${admin.username}, contractors=${user1.username}, ${user2.username}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
