const { prisma } = require('../../../../lib/prisma');
const { HttpError } = require('../../../../lib/auth');
const { withErrorHandling } = require('../../../../lib/apiHandler');

const GET = withErrorHandling(async (_request, { params }) => {
  const product = await prisma.product.findUnique({ where: { slug: params.slug } });
  if (!product) {
    throw new HttpError(404, 'Product not found');
  }
  return Response.json({ product });
});

module.exports = { GET };
