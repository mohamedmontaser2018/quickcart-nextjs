const { prisma } = require('../../../../lib/prisma');
const { getAuthUser, HttpError } = require('../../../../lib/auth');
const { withErrorHandling } = require('../../../../lib/apiHandler');

const GET = withErrorHandling(async (request, { params }) => {
  const user = getAuthUser(request);
  const order = await prisma.order.findUnique({
    where: { id: Number(params.id) },
    include: { items: { include: { product: true } } },
  });

  if (!order) {
    throw new HttpError(404, 'Order not found');
  }
  if (order.userId !== user.id && user.role !== 'admin') {
    throw new HttpError(403, 'Forbidden');
  }

  return Response.json({ order });
});

module.exports = { GET };
