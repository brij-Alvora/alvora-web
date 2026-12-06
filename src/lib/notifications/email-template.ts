import type { NotificationCategory } from "@/lib/notifications/categories";

const EYEBROW: Record<NotificationCategory, string> = {
  builder: "For builders",
  reviewer: "For your reviews",
  mentor: "For mentors",
  system: "Alvora system",
};

export type NotificationEmailInput = {
  preview: string;
  heading: string;
  message: string;
  category: NotificationCategory;
  ctaLabel?: string;
  ctaUrl?: string;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function notificationEmailParagraphs(message: string) {
  return message
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export function renderNotificationEmail(input: NotificationEmailInput) {
  const paragraphs = notificationEmailParagraphs(input.message);
  const preview = escapeHtml(input.preview);
  const heading = escapeHtml(input.heading);
  const eyebrow = escapeHtml(EYEBROW[input.category]);
  const body = paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px 0;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;font-size:16px;line-height:1.6;color:#15201c;">${escapeHtml(paragraph)}</p>`,
    )
    .join("");
  const cta =
    input.ctaLabel && input.ctaUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="background-color:#0f766e;border-radius:6px;">
                      <a href="${escapeHtml(input.ctaUrl)}" style="display:inline-block;padding:12px 22px;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;font-size:15px;font-weight:600;color:#f4fffc;text-decoration:none;">${escapeHtml(input.ctaLabel)}</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:20px 0 0 0;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.55;color:#5b6b64;">If the button does not work, use the link below:</p>
                <p style="margin:8px 0 0 0;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.55;"><a href="${escapeHtml(input.ctaUrl)}" style="color:#0f766e;font-weight:600;text-decoration:underline;">${escapeHtml(input.ctaLabel)}</a></p>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${heading}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f7f8f6;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preview}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f7f8f6;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;">
            <tr>
              <td style="padding:0 0 24px 0;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <img src="https://www.alvora-labs.com/brand/apex-bar.png" width="24" height="32" alt="Alvora" style="display:block;border:0;width:24px;height:32px;" />
                    </td>
                    <td style="padding-left:10px;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;font-size:20px;font-weight:500;color:#15201c;letter-spacing:-0.02em;vertical-align:middle;">Alvora</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="background-color:#ffffff;border:1px solid #d5ddd8;border-radius:10px;padding:32px 28px;">
                <p style="margin:0 0 8px 0;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#0f766e;">${eyebrow}</p>
                <h1 style="margin:0 0 16px 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;font-weight:400;color:#15201c;">${heading}</h1>
                ${body}
                ${cta}
              </td>
            </tr>
            <tr>
              <td style="padding:24px 4px 0 4px;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;font-size:13px;line-height:1.6;color:#5b6b64;">
                <p style="margin:0 0 4px 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;color:#15201c;">Alvora</p>
                <p style="margin:0 0 12px 0;">Prove the AI work you ship.</p>
                <p style="margin:0 0 12px 0;">
                  <a href="https://www.alvora-labs.com/privacy" style="color:#0f766e;text-decoration:none;">Privacy</a>
                  &nbsp;•&nbsp;
                  <a href="https://www.alvora-labs.com/terms" style="color:#0f766e;text-decoration:none;">Terms</a>
                  &nbsp;•&nbsp;
                  Support • <a href="mailto:hello@alvora-labs.com" style="color:#0f766e;text-decoration:none;">hello@alvora-labs.com</a>
                </p>
                <p style="margin:0;">If you did not expect this email, you can ignore it.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function renderNotificationEmailText(input: NotificationEmailInput) {
  const lines = [
    "Alvora",
    "",
    input.heading,
    "",
    ...notificationEmailParagraphs(input.message).flatMap((paragraph) => [
      paragraph,
      "",
    ]),
  ];
  if (input.ctaLabel && input.ctaUrl) {
    lines.push(`${input.ctaLabel}: ${input.ctaUrl}`, "");
  }
  lines.push(
    "Prove the AI work you ship.",
    "Privacy: https://www.alvora-labs.com/privacy",
    "Terms: https://www.alvora-labs.com/terms",
  );
  return lines.join("\n");
}
