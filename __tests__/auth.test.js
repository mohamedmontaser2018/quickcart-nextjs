const { POST: register } = require('../app/api/auth/register/route');
const { POST: login } = require('../app/api/auth/login/route');
const { makeRequest, resetDb, disconnectDb } = require('./helpers');

beforeEach(resetDb);
afterAll(disconnectDb);

describe('POST /api/auth/register', () => {
  it('creates a new user and returns a token', async () => {
    const res = await register(
      makeRequest({ method: 'POST', body: { email: 'a@test.com', password: 'secret1', name: 'Ada' } })
    );
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.token).toBeTruthy();
    expect(data.user).toMatchObject({ email: 'a@test.com', name: 'Ada', role: 'customer' });
  });

  it('rejects a duplicate email', async () => {
    await register(makeRequest({ method: 'POST', body: { email: 'a@test.com', password: 'secret1', name: 'Ada' } }));
    const res = await register(
      makeRequest({ method: 'POST', body: { email: 'a@test.com', password: 'secret2', name: 'Ada 2' } })
    );
    expect(res.status).toBe(409);
  });

  it('rejects a short password', async () => {
    const res = await register(
      makeRequest({ method: 'POST', body: { email: 'b@test.com', password: '123', name: 'Bo' } })
    );
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with correct credentials', async () => {
    await register(makeRequest({ method: 'POST', body: { email: 'a@test.com', password: 'secret1', name: 'Ada' } }));
    const res = await login(makeRequest({ method: 'POST', body: { email: 'a@test.com', password: 'secret1' } }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.token).toBeTruthy();
  });

  it('rejects a wrong password', async () => {
    await register(makeRequest({ method: 'POST', body: { email: 'a@test.com', password: 'secret1', name: 'Ada' } }));
    const res = await login(makeRequest({ method: 'POST', body: { email: 'a@test.com', password: 'wrong' } }));
    expect(res.status).toBe(401);
  });

  it('rejects an unknown email', async () => {
    const res = await login(makeRequest({ method: 'POST', body: { email: 'nobody@test.com', password: 'secret1' } }));
    expect(res.status).toBe(401);
  });
});
