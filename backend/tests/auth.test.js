import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import prisma from '../src/config/prisma.js';

const app = createApp();
const createdEmails = [];

function uniqueEmail(label = 'learner') {
  const email = `${label}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@auth-test.example`;
  createdEmails.push(email);
  return email;
}

afterAll(async () => {
  if (createdEmails.length > 0) {
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
  }
  await prisma.$disconnect();
});

describe('POST /api/auth/register', () => {
  it('creates an account, sets an httpOnly JWT cookie and never exposes the password hash', async () => {
    const email = uniqueEmail('register');
    const response = await request(app).post('/api/auth/register').send({
      name: '  Lena Hoffmann  ',
      email: email.toUpperCase(),
      password: 'German123',
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: 'Lena Hoffmann',
      email: email.toLowerCase(),
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(response.body.user).not.toHaveProperty('password');
    expect(response.body).not.toHaveProperty('token');

    const cookies = response.headers['set-cookie'] || [];
    expect(cookies.some((cookie) => cookie.startsWith('dp_token='))).toBe(true);
    expect(cookies.some((cookie) => /HttpOnly/i.test(cookie))).toBe(true);

    const stored = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    expect(stored).not.toBeNull();
    expect(stored.passwordHash).not.toBe('German123');
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('rejects duplicate emails case-insensitively', async () => {
    const email = uniqueEmail('duplicate');
    const first = await request(app).post('/api/auth/register').send({
      name: 'First User',
      email,
      password: 'German123',
    });
    expect(first.status).toBe(201);

    const second = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: email.toUpperCase(),
      password: 'German456',
    });

    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('EMAIL_IN_USE');
  });

  it('validates registration input with Zod and rejects unexpected fields', async () => {
    const weak = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });
    expect(weak.status).toBe(400);
    expect(weak.body.error.code).toBe('VALIDATION_ERROR');
    const paths = weak.body.error.details.map((detail) => detail.path);
    expect(paths).toEqual(expect.arrayContaining(['name', 'email', 'password']));

    const privilegeEscalation = await request(app).post('/api/auth/register').send({
      name: 'Mara Vogel',
      email: uniqueEmail('role'),
      password: 'German123',
      role: 'ADMIN',
    });
    expect(privilegeEscalation.status).toBe(400);
    expect(privilegeEscalation.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires a password with a letter, a number and at least 8 characters', async () => {
    const noNumber = await request(app).post('/api/auth/register').send({
      name: 'Mara Vogel',
      email: uniqueEmail('nonumber'),
      password: 'onlyletters',
    });
    expect(noNumber.status).toBe(400);

    const tooShort = await request(app).post('/api/auth/register').send({
      name: 'Mara Vogel',
      email: uniqueEmail('short'),
      password: 'Ab1',
    });
    expect(tooShort.status).toBe(400);
  });
});

describe('authentication session', () => {
  it('logs in, returns the current user and logs out', async () => {
    const email = uniqueEmail('session');
    await request(app).post('/api/auth/register').send({
      name: 'Jonas Weber',
      email,
      password: 'German123',
    });

    const agent = request.agent(app);

    const anonymousMe = await agent.get('/api/auth/me');
    expect(anonymousMe.status).toBe(401);
    expect(anonymousMe.body.error.code).toBe('UNAUTHENTICATED');

    const login = await agent.post('/api/auth/login').send({ email, password: 'German123' });
    expect(login.status).toBe(200);
    expect(login.body.user).toMatchObject({ name: 'Jonas Weber', email });
    expect(login.body.user).not.toHaveProperty('passwordHash');

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user).toMatchObject({ name: 'Jonas Weber', email });

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(200);

    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('rejects incorrect credentials with a generic message', async () => {
    const email = uniqueEmail('wrongpass');
    await request(app).post('/api/auth/register').send({
      name: 'Clara Schmid',
      email,
      password: 'German123',
    });

    const wrongPassword = await request(app).post('/api/auth/login').send({ email, password: 'Wrong1234' });
    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(wrongPassword.body.error.message).toBe('Invalid email or password');

    const unknownUser = await request(app)
      .post('/api/auth/login')
      .send({ email: uniqueEmail('unknown'), password: 'German123' });
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body.error.message).toBe('Invalid email or password');
  });

  it('rejects tampered JWTs', async () => {
    const response = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not.a.valid.token');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });
});
