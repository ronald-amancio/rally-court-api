import { prisma } from "./prisma.js";
import { sendReservationReminder } from "./email.js";

export async function sendDueReservationReminders() {
  const now = new Date();
  const dayAhead = new Date(now.getTime() + 24 * 60 * 60_000);
  const twoHours = new Date(now.getTime() + 2 * 60 * 60_000);
  const settings = await prisma.globalSetting.upsert({
    where: { id: "global" },
    update: {},
    create: { id: "global" },
  });
  const reservations = await prisma.reservation.findMany({
    where: { status: "CONFIRMED", startsAt: { gt: now, lte: dayAhead } },
    include: { user: true, court: true, courts: { include: { court: true } } },
  });
  for (const reservation of reservations) {
    const details = {
      reference: reservation.reference,
      customerName: reservation.user.displayName,
      customerEmail: reservation.user.email,
      courtName: (reservation.courts.length
        ? reservation.courts.map((line) => line.court.name)
        : [reservation.court.name]
      ).join(", "),
      startsAt: reservation.startsAt,
      endsAt: reservation.endsAt,
      totalMinor: reservation.totalMinor,
      timezone: settings.timezone,
    };
    if (
      reservation.startsAt <= twoHours &&
      !reservation.reminderTwoHoursSentAt
    ) {
      if (await sendReservationReminder(details, "TWO_HOURS"))
        await prisma.reservation.update({
          where: { id: reservation.id },
          data: { reminderTwoHoursSentAt: new Date() },
        });
    } else if (!reservation.reminderDayBeforeSentAt) {
      if (await sendReservationReminder(details, "DAY_BEFORE"))
        await prisma.reservation.update({
          where: { id: reservation.id },
          data: { reminderDayBeforeSentAt: new Date() },
        });
    }
  }
}
