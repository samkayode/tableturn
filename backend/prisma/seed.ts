import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // 1. Create one Dhaba
  const dhaba = await prisma.dhaba.create({
    data: {
      name: 'TableTurn Highway Dhaba',
      location: 'NH-16 Main Road',
    },
  });

  // 2. Create 5 Tables
  for (let i = 1; i <= 5; i++) {
    await prisma.table.create({
      data: {
        number: i,
        dhabaId: dhaba.id,
      },
    });
  }

  // 3. Create Sample Menu Items
  await prisma.menuItem.createMany({
    data: [
      { name: 'Tandoori Roti', price: 25, category: 'Tandoor', dhabaId: dhaba.id },
      { name: 'Butter Naan', price: 45, category: 'Tandoor', dhabaId: dhaba.id },
      { name: 'Paneer Butter Masala', price: 220, category: 'Main Course', dhabaId: dhaba.id },
      { name: 'Dal Tadka', price: 160, category: 'Main Course', dhabaId: dhaba.id },
      { name: 'Dhaba Thali', price: 180, category: 'Thali', dhabaId: dhaba.id },
      { name: 'Sweet Lassi', price: 60, category: 'Beverages', dhabaId: dhaba.id },
    ],
  });

  // 4. Create Captain & Kitchen Users
  const captainPassword = await bcrypt.hash('captain123', 10);
  const kitchenPassword = await bcrypt.hash('kitchen123', 10);

  await prisma.user.createMany({
    data: [
      {
        name: 'Rahul (Captain)',
        email: 'captain@tableturn.com',
        password: captainPassword,
        role: 'CAPTAIN',
        dhabaId: dhaba.id,
      },
      {
        name: 'Suresh (Kitchen)',
        email: 'kitchen@tableturn.com',
        password: kitchenPassword,
        role: 'KITCHEN',
        dhabaId: dhaba.id,
      },
    ],
  });

  console.log('Seed completed successfully!');
  console.log('Captain Login: captain@tableturn.com / captain123');
  console.log('Kitchen Login: kitchen@tableturn.com / kitchen123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });