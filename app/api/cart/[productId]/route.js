const { prisma } = require('../../../../lib/prisma');
const { getAuthUser, HttpError } = require('../../../../lib/auth');
const { withErrorHandling } = require('../../../../lib/apiHandler');

const DELETE = withErrorHandling(async (request, { params }) => {
  const user = getAuthUser(request);
  const productId = Number(params.productId);

  const existing = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId: user.id, productId } },
  });
  if (!existing) {
    throw new HttpError(404, 'Cart item not found');
  }

  await prisma.cartItem.delete({ where: { id: existing.id } });
  return Response.json({ ok: true });
});

module.exports = { DELETE };
