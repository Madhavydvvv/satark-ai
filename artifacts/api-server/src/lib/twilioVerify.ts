import twilio from "twilio";

const SID = process.env["TWILIO_ACCOUNT_SID"] ?? "";
const TOKEN = process.env["TWILIO_AUTH_TOKEN"] ?? "";
const VERIFY_SID = process.env["TWILIO_VERIFY_SERVICE_SID"] ?? "";

let client: ReturnType<typeof twilio> | null = null;
function getClient() {
  if (!SID || !TOKEN) throw new Error("Twilio not configured (missing TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN)");
  if (!VERIFY_SID) throw new Error("Twilio Verify service not configured (missing TWILIO_VERIFY_SERVICE_SID)");
  if (!client) client = twilio(SID, TOKEN);
  return client;
}

export function isTwilioConfigured(): boolean {
  return Boolean(SID && TOKEN && VERIFY_SID);
}

export async function startVerification(phone: string): Promise<{ status: string }> {
  const c = getClient();
  const v = await c.verify.v2.services(VERIFY_SID).verifications.create({ to: phone, channel: "sms" });
  return { status: v.status };
}

export async function checkVerification(phone: string, code: string): Promise<{ approved: boolean; status: string }> {
  const c = getClient();
  const r = await c.verify.v2.services(VERIFY_SID).verificationChecks.create({ to: phone, code });
  return { approved: r.status === "approved", status: r.status };
}
