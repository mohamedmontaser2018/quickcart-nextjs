const { prisma } = require('../../../lib/prisma');
const { getAuthUser, HttpError } = require('../../../lib/auth');
const { withErrorHandling } = require('../../../lib/apiHandler');

const GET = withErrorHandling(async (request) => {
  const user = getAuthUser(request);
  const items = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: true },
    orderBy: { id: 'asc' },
  });
  return Response.json({ items });
});

const POST = withErrorHandling(async (request) => {
  const user = getAuthUser(request);
  const body = await request.json();
  const { productId, quantity } = body || {};

  if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1) {
    throw new HttpError(400, 'productId and a positive integer quantity are required');
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    throw new HttpError(404, 'Product not found');
  }

  const item = await prisma.cartItem.upsert({
    where: { userId_productId: { userId: user.id, productId } },
    update: { quantity },
    create: { userId: user.id, productId, quantity },
    include: { product: true },
  });

  return Response.json({ item }, { status: 201 });
});

module.exports = { GET, POST };
