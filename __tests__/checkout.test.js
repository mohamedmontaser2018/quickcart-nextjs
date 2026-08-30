const { checkout, InsufficientStockError } = require('../lib/checkout');
const { prisma, resetDb, disconnectDb } = require('./helpers');

beforeEach(resetDb);
afterAll(disconnectDb);

async function seedUserAndProducts() {
  const user = await prisma.user.create({
    data: { email: 'buyer@test.com', passwordHash: 'x', name: 'Buyer' },
  });
  const mug = await prisma.product.create({
    data: { slug: 'mug', name: 'Mug', priceCents: 500, stock: 3 },
  });
  const shirt = await prisma.product.create({
    data: { slug: 'shirt', name: 'Shirt', priceCents: 2000, stock: 1 },
  });
  return { user, mug, shirt };
}

describe('checkout()', () => {
  it('creates an order, decrements stock, and clears the cart', async () => {
    const { user, mug, shirt } = await seedUserAndProducts();
    await prisma.cartItem.create({ data: { userId: user.id, productId: mug.id, quantity: 2 } });
    await prisma.cartItem.create({ data: { userId: user.id, productId: shirt.id, quantity: 1 } });

    const order = await checkout(prisma, user.id);

    expect(order.totalCents).toBe(500 * 2 + 2000 * 1);
    expect(order.items).toHaveLength(2);

    const updatedMug = await prisma.product.findUnique({ where: { id: mug.id } });
    const updatedShirt = await prisma.product.findUnique({ where: { id: shirt.id } });
    expect(updatedMug.stock).toBe(1);
    expect(updatedShirt.stock).toBe(0);

    const remainingCart = await prisma.cartItem.findMany({ where: { userId: user.id } });
    expect(remainingCart).toHaveLength(0);
  });

  it('rejects an empty cart', async () => {
    const { user } = await seedUserAndProducts();
    await expect(checkout(prisma, user.id)).rejects.toThrow('Cart is empty');
  });

  it('rolls back the whole order if any single line item is insufficient (no partial deduction)', async () => {
    const { user, mug, shirt } = await seedUserAndProducts();
    // mug: 3 in stock, requesting 2 (fine); shirt: 1 in stock, requesting 5 (insufficient)
    await prisma.cartItem.create({ data: { userId: user.id, productId: mug.id, quantity: 2 } });
    await prisma.cartItem.create({ data: { userId: user.id, productId: shirt.id, quantity: 5 } });

    await expect(checkout(prisma, user.id)).rejects.toThrow(InsufficientStockError);

    const untouchedMug = await prisma.product.findUnique({ where: { id: mug.id } });
    const untouchedShirt = await prisma.product.findUnique({ where: { id: shirt.id } });
    expect(untouchedMug.stock).toBe(3);
    expect(untouchedShirt.stock).toBe(1);

    const orders = await prisma.order.findMany({ where: { userId: user.id } });
    expect(orders).toHaveLength(0);

    const cartStillThere = await prisma.cartItem.findMany({ where: { userId: user.id } });
    expect(cartStillThere).toHaveLength(2);
  });

  it('prevents overselling when two checkouts race for the last unit', async () => {
    const { mug } = await seedUserAndProducts();
    await prisma.product.update({ where: { id: mug.id }, data: { stock: 1 } });

    const buyerA = await prisma.user.create({ data: { email: 'a2@test.com', passwordHash: 'x', name: 'A' } });
    const buyerB = await prisma.user.create({ data: { email: 'b2@test.com', passwordHash: 'x', name: 'B' } });
    await prisma.cartItem.create({ data: { userId: buyerA.id, productId: mug.id, quantity: 1 } });
    await prisma.cartItem.create({ data: { userId: buyerB.id, productId: mug.id, quantity: 1 } });

    const results = await Promise.allSettled([checkout(prisma, buyerA.id), checkout(prisma, buyerB.id)]);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const finalStock = await prisma.product.findUnique({ where: { id: mug.id } });
    expect(finalStock.stock).toBe(0);
  });
});
