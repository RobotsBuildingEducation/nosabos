import { getAccountLoadCopy } from "../utils/accountLoadCopy";

// Full-page boot screen for when the signed-in account couldn't be read.
// Nothing is written and the stored key is untouched; the learner retries
// once their connection is back. Styled with the boot loader's classes
// (index.html) so it matches the screen it replaces.
export default function AccountLoadRetryScreen({ language = "en", onRetry }) {
  const copy = getAccountLoadCopy(language);
  const isRtl = String(language || "").toLowerCase().startsWith("ar");
  return (
    <div className="loading-ellipsis" role="alert" dir={isRtl ? "rtl" : "ltr"}>
      <div
        style={{
          maxWidth: "min(340px, 88vw)",
          textAlign: "center",
          lineHeight: 1.45,
        }}
      >
        <p
          style={{
            margin: "0 0 8px",
            fontSize: "17px",
            fontWeight: 600,
            color: "var(--app-text-primary, inherit)",
          }}
        >
          {copy.title}
        </p>
        <p style={{ margin: "0 0 18px", fontSize: "14px" }}>{copy.body}</p>
        <button type="button" className="loading-ellipsis__retry" onClick={onRetry}>
          {copy.retry}
        </button>
      </div>
    </div>
  );
}
