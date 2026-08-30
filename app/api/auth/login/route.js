const { prisma } = require('../../../../lib/prisma');
const { comparePassword, signToken, HttpError } = require('../../../../lib/auth');
const { withErrorHandling } = require('../../../../lib/apiHandler');

const POST = withErrorHandling(async (request) => {
  const body = await request.json();
  const { email, password } = body || {};

  if (!email || !password) {
    throw new HttpError(400, 'email and password are required');
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await comparePassword(password, user.passwordHash))) {
    throw new HttpError(401, 'Invalid email or password');
  }

  const token = signToken(user);
  return Response.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});

module.exports = { POST };
