const { prisma } = require('../../../lib/prisma');
const { getAuthUser, requireRole, HttpError } = require('../../../lib/auth');
const { withErrorHandling } = require('../../../lib/apiHandler');

const GET = withErrorHandling(async (request) => {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');

  const products = await prisma.product.findMany({
    where: category ? { category } : undefined,
    orderBy: { createdAt: 'desc' },
  });
  return Response.json({ products });
});

const POST = withErrorHandling(async (request) => {
  const user = getAuthUser(request);
  requireRole(user, 'admin');

  const body = await request.json();
  const { slug, name, description, priceCents, imageUrl, stock, category } = body || {};

  if (!slug || !name || !Number.isInteger(priceCents) || priceCents < 0) {
    throw new HttpError(400, 'slug, name, and a non-negative integer priceCents are required');
  }

  const product = await prisma.product.create({
    data: {
      slug,
      name,
      description: description || '',
      priceCents,
      imageUrl: imageUrl || '',
      stock: Number.isInteger(stock) ? stock : 0,
      category: category || 'general',
    },
  });

  return Response.json({ product }, { status: 201 });
});

module.exports = { GET, POST };
