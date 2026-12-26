import "server-only";

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// Accepts "<a@b.com>", "a@b.com" or "Name <a@b.com>" and returns just the address.
function fromAddress() {
  const raw = process.env.RESEND_FROM_EMAIL ?? "";
  return raw.match(/<([^>]+)>/)?.[1] ?? (raw.trim() || "onboarding@resend.dev");
}

/** Never throws: a failed email must not break sign-up. Returns whether it was sent. */
export async function sendEmail(to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn("RESEND_API_KEY is not set, so no email was sent.");
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: `kojoif <${fromAddress()}>`, to: [to], subject, html }),
    });
    if (!res.ok) {
      console.error("Resend refused the email:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error("Could not reach Resend:", error);
    return false;
  }
}

export async function sendVerificationEmail(to: string, name: string, url: string) {
  // While developing, the link is printed here so you can test with any address.
  if (process.env.NODE_ENV !== "production") {
    console.log(`\n[kojoif] Verification link for ${to}:\n${url}\n`);
  }

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#0e2f33">
      <h2 style="margin:0 0 12px">Verify your email</h2>
      <p>Hi ${escapeHtml(name.split(" ")[0] || "there")},</p>
      <p>Please confirm this email address to finish setting up your kojoif account.</p>
      <p style="margin:24px 0">
        <a href="${url}" style="background:#17575c;color:#ffffff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:bold">
          Verify email
        </a>
      </p>
      <p style="font-size:12px;color:#666">If you didn't create a kojoif account, you can ignore this message.</p>
    </div>`;
  return sendEmail(to, "Verify your email for kojoif", html);
}