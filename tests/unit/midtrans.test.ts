import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  mapMidtransStatus,
  verifyMidtransSignature,
} from "@/lib/payments/midtrans";

const serverKey = "test-server-key";

function signature(orderId: string, statusCode: string, amount: string) {
  return createHash("sha512")
    .update(`${orderId}${statusCode}${amount}${serverKey}`)
    .digest("hex");
}

test("Midtrans signature only accepts a matching notification", () => {
  const notification = {
    order_id: "WF-123",
    status_code: "200",
    gross_amount: "25000.00",
    signature_key: signature("WF-123", "200", "25000.00"),
  };
  assert.equal(verifyMidtransSignature(notification, serverKey), true);
  assert.equal(
    verifyMidtransSignature(
      { ...notification, gross_amount: "25001.00" },
      serverKey
    ),
    false
  );
});

test("Midtrans maps settlement, accepted capture, cancellation and pending statuses", () => {
  assert.equal(mapMidtransStatus("settlement"), "verified");
  assert.equal(mapMidtransStatus("capture", "accept"), "verified");
  assert.equal(mapMidtransStatus("capture", "challenge"), "pending");
  assert.equal(mapMidtransStatus("expire"), "rejected");
  assert.equal(mapMidtransStatus("pending"), "pending");
});
