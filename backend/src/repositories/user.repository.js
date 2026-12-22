import prisma from '../config/prisma.js';

export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
};

export const userRepository = {
  findByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  },

  findById(id) {
    return prisma.user.findUnique({ where: { id }, select: publicUserSelect });
  },

  create({ name, email, passwordHash }) {
    return prisma.user.create({
      data: { name, email, passwordHash },
      select: publicUserSelect,
    });
  },
};

export default userRepository;
