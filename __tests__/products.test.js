const { GET: listProducts, POST: createProduct } = require('../app/api/products/route');
const { GET: getProduct } = require('../app/api/products/[slug]/route');
const { signToken } = require('../lib/auth');
const { makeRequest, resetDb, disconnectDb, prisma } = require('./helpers');

beforeEach(resetDb);
afterAll(disconnectDb);

async function makeAdmin() {
  const admin = await prisma.user.create({
    data: { email: 'admin@test.com', passwordHash: 'x', name: 'Admin', role: 'admin' },
  });
  return { admin, token: signToken(admin) };
}

describe('GET /api/products', () => {
  it('lists all products', async () => {
    await prisma.product.create({ data: { slug: 'mug', name: 'Mug', priceCents: 500 } });
    await prisma.product.create({ data: { slug: 'shirt', name: 'Shirt', priceCents: 2000 } });

    const res = await listProducts(makeRequest());
    const data = await res.json();
    expect(data.products).toHaveLength(2);
  });

  it('filters by category', async () => {
    await prisma.product.create({ data: { slug: 'mug', name: 'Mug', priceCents: 500, category: 'kitchen' } });
    await prisma.product.create({ data: { slug: 'shirt', name: 'Shirt', priceCents: 2000, category: 'apparel' } });

    const res = await listProducts(makeRequest({ url: 'http://localhost/api/products?category=kitchen' }));
    const data = await res.json();
    expect(data.products).toHaveLength(1);
    expect(data.products[0].slug).toBe('mug');
  });
});

describe('POST /api/products', () => {
  it('rejects unauthenticated requests', async () => {
    const res = await createProduct(
      makeRequest({ method: 'POST', body: { slug: 'mug', name: 'Mug', priceCents: 500 } })
    );
    expect(res.status).toBe(401);
  });

  it('rejects non-admin users', async () => {
    const customer = await prisma.user.create({ data: { email: 'c@test.com', passwordHash: 'x', name: 'C' } });
    const res = await createProduct(
      makeRequest({
        method: 'POST',
        token: signToken(customer),
        body: { slug: 'mug', name: 'Mug', priceCents: 500 },
      })
    );
    expect(res.status).toBe(403);
  });

  it('allows an admin to create a product', async () => {
    const { token } = await makeAdmin();
    const res = await createProduct(
      makeRequest({ method: 'POST', token, body: { slug: 'mug', name: 'Mug', priceCents: 500, stock: 10 } })
    );
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.product).toMatchObject({ slug: 'mug', stock: 10 });
  });
});

describe('GET /api/products/[slug]', () => {
  it('returns a single product', async () => {
    await prisma.product.create({ data: { slug: 'mug', name: 'Mug', priceCents: 500 } });
    const res = await getProduct(makeRequest(), { params: { slug: 'mug' } });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.product.name).toBe('Mug');
  });

  it('returns 404 for an unknown slug', async () => {
    const res = await getProduct(makeRequest(), { params: { slug: 'nope' } });
    expect(res.status).toBe(404);
  });
});
