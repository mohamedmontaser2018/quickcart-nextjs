const { HttpError } = require('./auth');

class InsufficientStockError extends HttpError {
  constructor(productId, productName) {
    super(409, `Insufficient stock for product "${productName}" (id ${productId})`);
    this.productId = productId;
  }
}

/**
 * Converts a user's cart into an Order inside a single database transaction.
 *
 * Stock is decremented with a guarded `updateMany` (WHERE stock >= quantity) rather
 * than a read-then-write, so two concurrent checkouts racing for the same last unit
 * cannot both succeed — the loser's updateMany matches zero rows, which throws and
 * rolls back everything done so far in the transaction (including any stock already
 * decremented for earlier items in the same order). No partial orders, no oversold stock.
 */
async function checkout(prisma, userId) {
  return prisma.$transaction(async (tx) => {
    const cartItems = await tx.cartItem.findMany({
      where: { userId },
      include: { product: true },
    });

    if (cartItems.length === 0) {
      throw new HttpError(400, 'Cart is empty');
    }

    let totalCents = 0;
    const orderItemsData = [];

    for (const item of cartItems) {
      const { product, quantity } = item;
      const result = await tx.product.updateMany({
        where: { id: product.id, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });

      if (result.count === 0) {
        throw new InsufficientStockError(product.id, product.name);
      }

      totalCents += product.priceCents * quantity;
      orderItemsData.push({
        productId: product.id,
        quantity,
        unitPriceCents: product.priceCents,
      });
    }

    const order = await tx.order.create({
      data: {
        userId,
        totalCents,
        status: 'paid',
        items: { create: orderItemsData },
      },
      include: { items: true },
    });

    await tx.cartItem.deleteMany({ where: { userId } });

    return order;
  });
}

module.exports = { checkout, InsufficientStockError };
