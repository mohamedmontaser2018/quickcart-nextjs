const { prisma } = require('../lib/prisma');
const { hashPassword } = require('../lib/auth');

async function main() {
  const products = [
    { slug: 'ceramic-mug', name: 'Ceramic Mug', description: 'A sturdy 12oz mug.', priceCents: 1200, stock: 25, category: 'kitchen' },
    { slug: 'canvas-tote', name: 'Canvas Tote Bag', description: 'Everyday cotton tote.', priceCents: 1800, stock: 40, category: 'accessories' },
    { slug: 'graphic-tee', name: 'Graphic T-Shirt', description: '100% cotton, unisex fit.', priceCents: 2500, stock: 15, category: 'apparel' },
    { slug: 'notebook', name: 'Dot-Grid Notebook', description: '160 pages, hardcover.', priceCents: 1400, stock: 60, category: 'stationery' },
    { slug: 'wireless-mouse', name: 'Wireless Mouse', description: 'Compact, USB-C rechargeable.', priceCents: 3200, stock: 10, category: 'electronics' },
  ];

  for (const p of products) {
    await prisma.product.upsert({ where: { slug: p.slug }, update: p, create: p });
  }

  const adminEmail = 'admin@quickcart.dev';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await hashPassword('admin12345'),
        name: 'Admin',
        role: 'admin',
      },
    });
  }

  console.log(`Seeded ${products.length} products and ensured admin user (${adminEmail} / admin12345).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
