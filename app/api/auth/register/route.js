const { prisma } = require('../../../../lib/prisma');
const { hashPassword, signToken, HttpError } = require('../../../../lib/auth');
const { withErrorHandling } = require('../../../../lib/apiHandler');

const POST = withErrorHandling(async (request) => {
  const body = await request.json();
  const { email, password, name } = body || {};

  if (!email || !password || !name) {
    throw new HttpError(400, 'email, password, and name are required');
  }
  if (password.length < 6) {
    throw new HttpError(400, 'password must be at least 6 characters');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { email, passwordHash, name, role: 'customer' },
  });

  const token = signToken(user);
  return Response.json(
    { token, user: { id: user.id, email: user.email, name: user.name, role: user.role } },
    { status: 201 }
  );
});

module.exports = { POST };
