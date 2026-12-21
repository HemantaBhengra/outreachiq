import { prisma } from "../lib/prisma";
import { BadRequestError } from "../utils/errors";
import { readUnsubscribeToken } from "../utils/unsubscribeToken";

export async function unsubscribe(token: string): Promise<void> {
  const leadId = readUnsubscribeToken(token);
  if (!leadId) throw new BadRequestError("Invalid unsubscribe token");

  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    select: { id: true, email: true },
  });
  if (!lead) return;

  await prisma.$transaction([
    prisma.lead.update({
      where: { id: lead.id },
      data: { consentAt: null, consentSource: null },
    }),
    prisma.suppressionList.upsert({
      where: { email: lead.email },
      create: {
        email: lead.email,
        reason: "unsubscribe",
        source: "one-click-email-unsubscribe",
      },
      update: {
        reason: "unsubscribe",
        source: "one-click-email-unsubscribe",
      },
    }),
  ]);
}
