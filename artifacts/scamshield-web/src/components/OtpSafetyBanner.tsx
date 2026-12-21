import { useId } from "react";
import { KeyRound } from "lucide-react";

/**
 * A short, always-visible reminder never to share an OTP, in English and
 * simple Hindi. It sits in the normal page flow (not fixed or modal), so it
 * never covers the checker on small screens.
 */
export function OtpSafetyBanner() {
  const headingId = useId();

  return (
    <aside
      role="note"
      aria-labelledby={headingId}
      className="mb-6 flex items-start gap-3 rounded-lg border-l-4 border-amber-500 bg-amber-50 p-3 text-amber-950 sm:p-4"
      data-testid="banner-otp-safety"
    >
      <KeyRound
        className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
        aria-hidden="true"
      />
      <div className="min-w-0 space-y-1 text-sm leading-relaxed">
        <p id={headingId} className="font-semibold">
          Safety tip: never share your OTP
        </p>
        <p>
          No bank, company or government office will ever ask for your OTP, not
          on a call, a message or a website.
        </p>
        <p lang="hi">
          अपना OTP किसी को न बताएँ। कोई भी बैंक या कंपनी कभी OTP नहीं माँगती।
        </p>
      </div>
    </aside>
  );
}
