const { GET: getCart, POST: addToCart } = require('../app/api/cart/route');
const { DELETE: removeFromCart } = require('../app/api/cart/[productId]/route');
const { POST: checkoutRoute } = require('../app/api/orders/route');
const { signToken } = require('../lib/auth');
const { makeRequest, resetDb, disconnectDb, prisma } = require('./helpers');

beforeEach(resetDb);
afterAll(disconnectDb);

async function makeCustomerWithProduct() {
  const user = await prisma.user.create({ data: { email: 'c@test.com', passwordHash: 'x', name: 'C' } });
  const product = await prisma.product.create({ data: { slug: 'mug', name: 'Mug', priceCents: 500, stock: 5 } });
  return { user, product, token: signToken(user) };
}

describe('cart routes', () => {
  it('rejects unauthenticated access', async () => {
    const res = await getCart(makeRequest());
    expect(res.status).toBe(401);
  });

  it('adds an item to the cart', async () => {
    const { product, token } = await makeCustomerWithProduct();
    const res = await addToCart(
      makeRequest({ method: 'POST', token, body: { productId: product.id, quantity: 2 } })
    );
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.item.quantity).toBe(2);
  });

  it('upserts quantity when adding the same product twice', async () => {
    const { product, token } = await makeCustomerWithProduct();
    await addToCart(makeRequest({ method: 'POST', token, body: { productId: product.id, quantity: 2 } }));
    const res = await addToCart(
      makeRequest({ method: 'POST', token, body: { productId: product.id, quantity: 5 } })
    );
    const data = await res.json();
    expect(data.item.quantity).toBe(5);

    const listRes = await getCart(makeRequest({ token }));
    const listData = await listRes.json();
    expect(listData.items).toHaveLength(1);
  });

  it('removes an item from the cart', async () => {
    const { product, token } = await makeCustomerWithProduct();
    await addToCart(makeRequest({ method: 'POST', token, body: { productId: product.id, quantity: 1 } }));
    const res = await removeFromCart(makeRequest({ method: 'DELETE', token }), {
      params: { productId: String(product.id) },
    });
    expect(res.status).toBe(200);

    const listRes = await getCart(makeRequest({ token }));
    const listData = await listRes.json();
    expect(listData.items).toHaveLength(0);
  });
});

describe('POST /api/orders (checkout)', () => {
  it('turns a cart into an order end-to-end through the route', async () => {
    const { product, token } = await makeCustomerWithProduct();
    await addToCart(makeRequest({ method: 'POST', token, body: { productId: product.id, quantity: 3 } }));

    const res = await checkoutRoute(makeRequest({ method: 'POST', token }));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.order.totalCents).toBe(1500);

    const cartAfter = await getCart(makeRequest({ token }));
    expect((await cartAfter.json()).items).toHaveLength(0);
  });

  it('returns 400 when checking out an empty cart', async () => {
    const { token } = await makeCustomerWithProduct();
    const res = await checkoutRoute(makeRequest({ method: 'POST', token }));
    expect(res.status).toBe(400);
  });
});
