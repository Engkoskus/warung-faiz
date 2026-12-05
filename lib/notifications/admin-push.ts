import { sendNotification, setVapidDetails } from "web-push";
import { getSql } from "@/lib/db";

interface SubscriptionRow {
  endpoint: string;
  p256dh: string;
  auth: string;
}

function configuredVapidDetails():
  | { publicKey: string; privateKey: string; subject: string }
  | null {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return null;
  return { publicKey, privateKey, subject };
}

function statusCodeFrom(error: unknown): number | undefined {
  if (!error || typeof error !== "object" || !("statusCode" in error)) {
    return undefined;
  }
  return typeof error.statusCode === "number" ? error.statusCode : undefined;
}

export async function notifyAdminsOfNewOrder(input: {
  orderNumber: string;
  adminOrderUrl: string;
}): Promise<void> {
  const vapid = configuredVapidDetails();
  if (!vapid) {
    console.error(
      "[push] VAPID credentials are missing; admin order notification was skipped."
    );
    return;
  }

  try {
    const sql = await getSql();
    const subscriptions = await sql.query<SubscriptionRow>(
      "select endpoint, p256dh, auth from admin_push_subscriptions"
    );
    if (subscriptions.length === 0) return;

    setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
    const payload = JSON.stringify({
      title: "Pesanan baru WARUNG FAIZ",
      body: `${input.orderNumber} masuk dan menunggu konfirmasi.`,
      orderNumber: input.orderNumber,
      url: input.adminOrderUrl,
    });

    await Promise.all(
      subscriptions.map(async (subscription) => {
        try {
          await sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: {
                p256dh: subscription.p256dh,
                auth: subscription.auth,
              },
            },
            payload,
            { TTL: 60 * 60, urgency: "high" }
          );
        } catch (error) {
          if (statusCodeFrom(error) === 404 || statusCodeFrom(error) === 410) {
            try {
              await sql.query(
                "delete from admin_push_subscriptions where endpoint = $1",
                [subscription.endpoint]
              );
            } catch (cleanupError) {
              console.error("[push] Failed to remove expired subscription:", cleanupError);
            }
            return;
          }
          console.error(
            `[push] Failed to notify a device about ${input.orderNumber}:`,
            error
          );
        }
      })
    );
  } catch (error) {
    console.error(
      `[push] Failed to dispatch notification for ${input.orderNumber}:`,
      error
    );
  }
}
