const { prisma } = require('../../../lib/prisma');
const { getAuthUser } = require('../../../lib/auth');
const { withErrorHandling } = require('../../../lib/apiHandler');
const { checkout } = require('../../../lib/checkout');

const GET = withErrorHandling(async (request) => {
  const user = getAuthUser(request);
  const where = user.role === 'admin' ? {} : { userId: user.id };
  const orders = await prisma.order.findMany({
    where,
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });
  return Response.json({ orders });
});

const POST = withErrorHandling(async (request) => {
  const user = getAuthUser(request);
  const order = await checkout(prisma, user.id);
  return Response.json({ order }, { status: 201 });
});

module.exports = { GET, POST };
