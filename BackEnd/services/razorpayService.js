import crypto from "crypto";

const getCredentials = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    const error = new Error("Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");
    error.statusCode = 503;
    throw error;
  }
  return { keyId, keySecret };
};

export const createRazorpayOrder = async ({ amount, receipt }) => {
  const { keyId, keySecret } = getCredentials();
  if (!Number.isInteger(amount) || amount <= 0) {
    const error = new Error("Payment amount must be a positive integer in paise.");
    error.statusCode = 400;
    throw error;
  }
  if (!receipt || String(receipt).length > 40) {
    const error = new Error("A valid payment receipt is required.");
    error.statusCode = 400;
    throw error;
  }
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ amount, currency: "INR", receipt })
  });
  const order = await response.json();
  if (!response.ok) {
    const error = new Error(order.error?.description || "Unable to create Razorpay order");
    error.statusCode = response.status;
    throw error;
  }
  return { order, keyId };
};

export const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  const { keySecret } = getCredentials();
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(String(signature || ""));
  return expectedBuffer.length === actualBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, actualBuffer);
};
