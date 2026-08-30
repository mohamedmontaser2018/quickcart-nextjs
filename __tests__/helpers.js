const { prisma } = require('../lib/prisma');

function makeRequest({ method = 'GET', url = 'http://localhost/api/test', body, token } = {}) {
  const headers = new Headers();
  if (token) headers.set('authorization', `Bearer ${token}`);
  if (body !== undefined) headers.set('content-type', 'application/json');

  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

async function resetDb() {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();
}

async function disconnectDb() {
  await prisma.$disconnect();
}

module.exports = { makeRequest, resetDb, disconnectDb, prisma };
