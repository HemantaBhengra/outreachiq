import { prisma } from "../../lib/prisma";
import { generateToken } from "../../utils/jwt";
import { hashPassword } from "../../utils/password";

export async function getIntegrationAuthHeader(
  email = "route-tests@outreachiq.test"
): Promise<string> {
  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    try {
      user = await prisma.user.create({
        data: {
          email,
          hashedPassword: await hashPassword("Route-test-password-123"),
        },
      });
    } catch (error) {
      if (
        typeof error !== "object" ||
        error === null ||
        !("code" in error) ||
        error.code !== "P2002"
      ) {
        throw error;
      }
      user = await prisma.user.findUnique({ where: { email } });
      if (!user) throw error;
    }
  }
  return `Bearer ${generateToken(user.id)}`;
}
