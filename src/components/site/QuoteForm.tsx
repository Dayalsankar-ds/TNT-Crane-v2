"use client";

/**
 * QUOTE FORM — the one Request a Quote form, shared by the homepage quote
 * section, /safety, /contact and /services/crane-rental.
 *
 * REWORKED 2026-12-22 (client review 2026-12-17: "The project details form
 * feels awkward … using Maxim Crane Works' request-a-quote form as a
 * reference"). From that reference: who you are, where and when the job is,
 * then ONE open question that says what to include. The old form split
 * required and optional fields into two blocks and asked for the location
 * twice (City/State above, Address below). Project name and Duration are
 * gone as separate fields; the job-details prompt covers them. Added: ZIP /
 * postal code, a State/Province list, and the service, in the site-wide
 * order and pre-selected from ?service=, which the service CTAs already send.
 *
 * MULTIPLE SERVICES (client call 2026-12-23): "Service needed" is now a set of
 * checkboxes, at least one required; the picks are sent as one comma-separated
 * `service` value. A native checkbox group has no "at least one" rule, so the
 * first box carries the validity message.
 *
 * ⚠ PENDING INTEGRATION: submitContact() has no destination yet. Until it
 * does, submitting says plainly that nothing was sent and offers the phone
 * line and a pre-filled email. This form used to show "Request received"
 * without sending anything; it must never do that.
 *
 * Field ids are prefixed with useId(), so the form can appear twice on a page.
 */

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import Button from "./Button";
import { SERVICES, SERVICE_OPTIONS } from "./services";
import { submitContact, type SubmitResult } from "@/components/contact/submitContact";

/** Figma input look: grey filled box, no border until focus. */
const fField =
  "mt-2 w-full rounded-md border border-transparent bg-[#ececee] px-4 py-3 font-body text-base text-black placeholder:text-black/55 focus:border-tnt-amber focus:bg-white focus:ring-1 focus:ring-tnt-amber focus:outline-none";
const fLabel = "block font-body text-[15px] font-semibold text-black";

const POSTAL = "\\d{5}(-\\d{4})?|[A-Za-z]\\d[A-Za-z] ?\\d[A-Za-z]\\d";

const STATES =
  "Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,District of Columbia,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming".split(",");
const PROVINCES =
  "Alberta,British Columbia,Manitoba,New Brunswick,Newfoundland and Labrador,Northwest Territories,Nova Scotia,Nunavut,Ontario,Prince Edward Island,Quebec,Saskatchewan,Yukon".split(",");

/** Labels for the emailed copy, in form order. */
const EMAIL_FIELDS: [string, string][] = [
  ["name", "Name"],
  ["company", "Company"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["service", "Services needed"],
  ["start", "Start date"],
  ["address", "Jobsite address"],
  ["city", "City"],
  ["state", "State / province"],
  ["zip", "ZIP / postal code"],
  ["details", "Job details"],
  ["consent", "Text message consent"],
  ["file", "Attachment (please attach to this email)"],
];

function mailtoFor(data: Record<string, string>) {
  const body = EMAIL_FIELDS.filter(([k]) => data[k])
    .map(([k, l]) => `${l}: ${data[k]}`)
    .join("\n")
    .slice(0, 1800); // mail apps truncate very long mailto: links
  const subject = `Quote request: ${data.service}, ${data.city}, ${data.state}`;
  return `mailto:info@tntcrane.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** The ?service= id from the URL; "" on the server and when absent. */
const noSubscribe = () => () => {};
const readService = () => new URLSearchParams(window.location.search).get("service") ?? "";
const serverService = () => "";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="mt-7 border-t border-black/10 pt-6 first-of-type:mt-6 first-of-type:border-t-0 first-of-type:pt-0">
      <legend className="float-left mb-5 w-full font-display text-xl leading-none text-black uppercase">{title}</legend>
      <div className="clear-both grid gap-5 sm:grid-cols-6">{children}</div>
    </fieldset>
  );
}

function Field({ id, label, optional, span = "sm:col-span-3", children }: {
  id: string;
  label: string;
  optional?: boolean;
  span?: string;
  children: ReactNode;
}) {
  return (
    <div className={span}>
      <label htmlFor={id} className={fLabel}>
        {label}
        {optional && <span className="ml-1 font-normal text-black/60">(optional)</span>}
      </label>
      {children}
    </div>
  );
}

/** Pick one or more services. */
function ServicePicker({ labelId, initial }: { labelId: string; initial: string }) {
  const [picked, setPicked] = useState<string[]>(initial ? [initial] : []);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    first.current?.setCustomValidity(picked.length ? "" : "Select at least one service.");
  }, [picked]);

  return (
    <div role="group" aria-labelledby={labelId} className="sm:col-span-6">
      <p id={labelId} className={fLabel}>
        Services needed <span className="font-normal text-black/60">(select all that apply)</span>
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {SERVICE_OPTIONS.map((s, i) => (
          <label
            key={s}
            className="flex cursor-pointer items-center gap-3 rounded-md border border-transparent bg-[#ececee] px-4 py-3 font-body text-[15px] text-black transition-colors hover:border-black/25 has-checked:border-tnt-amber has-checked:bg-tnt-amber/10 has-checked:font-semibold has-focus-visible:ring-2 has-focus-visible:ring-tnt-amber"
          >
            <input
              ref={i === 0 ? first : undefined}
              type="checkbox"
              name="service"
              value={s}
              checked={picked.includes(s)}
              onChange={(e) => setPicked((p) => (e.target.checked ? [...p, s] : p.filter((x) => x !== s)))}
              className="h-4 w-4 shrink-0 accent-tnt-amber"
            />
            {s}
          </label>
        ))}
      </div>
    </div>
  );
}

type Status = "idle" | "submitting" | SubmitResult["status"];

export default function QuoteForm() {
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const [status, setStatus] = useState<Status>("idle");
  const [mailto, setMailto] = useState("");
  const busy = useRef(false); // blocks a double-click before React re-renders
  const serviceId = useSyncExternalStore(noSubscribe, readService, serverService);
  const initialService = SERVICES.find((s) => s.id === serviceId)?.label ?? "";

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setStatus("submitting");
    const data: Record<string, string> = {};
    for (const [k, v] of new FormData(e.currentTarget)) {
      const text = v instanceof File ? v.name : v.trim(); // file name only
      if (text) data[k] = data[k] ? `${data[k]}, ${text}` : text; // several services
    }
    let next: Status = "failed";
    try {
      next = (await submitContact("quote", data)).status;
    } catch {
      // stays "failed"
    }
    busy.current = false;
    setMailto(mailtoFor(data));
    setStatus(next);
  };

  if (status === "sent")
    return (
      <div role="status" className="self-start rounded-2xl border border-black/10 bg-white p-8 shadow-[0_12px_40px_rgba(0,0,0,0.12)] sm:p-10">
        <p className="font-display text-3xl text-black uppercase sm:text-4xl">Request received</p>
        <p className="mt-3 max-w-md font-body text-base text-tnt-body">
          Thanks. A TNT sales representative will be in touch shortly. For anything urgent, call{" "}
          <a href="tel:+18007992505" className="font-semibold text-black underline underline-offset-2">1-800-799-2505</a>.
        </p>
      </div>
    );

  return (
    <form
      onSubmit={onSubmit}
      aria-busy={status === "submitting"}
      className="rounded-2xl border border-black/10 bg-white p-6 shadow-[0_12px_40px_rgba(0,0,0,0.12)] sm:p-9"
    >
      <h3 className="font-display text-3xl leading-none text-black uppercase">Tell us about your job</h3>
      <p className="mt-3 border-b border-black/15 pb-5 font-body text-sm text-black/65">
        All fields are required unless marked optional.
      </p>

      <Group title="Your details">
        <Field id={id("name")} label="Full name">
          <input id={id("name")} name="name" required autoComplete="name" className={fField} />
        </Field>
        <Field id={id("company")} label="Company">
          <input id={id("company")} name="company" required autoComplete="organization" className={fField} />
        </Field>
        <Field id={id("email")} label="Email">
          <input id={id("email")} name="email" type="email" required autoComplete="email" className={fField} />
        </Field>
        <Field id={id("phone")} label="Phone">
          <input id={id("phone")} name="phone" type="tel" required autoComplete="tel" className={fField} />
        </Field>
      </Group>

      <Group title="Your job">
        {/* key: re-applies the default once the URL is readable on the client */}
        <ServicePicker key={initialService} labelId={id("services")} initial={initialService} />
        <Field id={id("start")} label="Start date" optional span="sm:col-span-6">
          <input id={id("start")} name="start" type="date" className={fField} />
        </Field>
        <Field id={id("address")} label="Jobsite address" optional span="sm:col-span-6">
          <input id={id("address")} name="address" className={fField} />
        </Field>
        <Field id={id("city")} label="City" span="sm:col-span-2">
          <input id={id("city")} name="city" required className={fField} />
        </Field>
        <Field id={id("state")} label="State / province" span="sm:col-span-2">
          <select id={id("state")} name="state" required defaultValue="" className={fField}>
            <option value="" disabled>Select</option>
            <optgroup label="United States">{STATES.map((s) => <option key={s}>{s}</option>)}</optgroup>
            <optgroup label="Canada">{PROVINCES.map((s) => <option key={s}>{s}</option>)}</optgroup>
          </select>
        </Field>
        <Field id={id("zip")} label="ZIP / postal" optional span="sm:col-span-2">
          <input
            id={id("zip")}
            name="zip"
            pattern={POSTAL}
            title="5-digit ZIP (77001) or Canadian postal code (T2P 1J9)"
            className={fField}
          />
        </Field>
        <Field id={id("details")} label="Job details" span="sm:col-span-6">
          <textarea
            id={id("details")}
            name="details"
            required
            rows={4}
            aria-describedby={id("details-hint")}
            className={`${fField} resize-y`}
          />
          <p id={id("details-hint")} className="mt-1.5 font-body text-[13px] leading-relaxed text-black/65">
            What needs lifting, moving or storing? Include weight, dimensions, lift height and radius, and how long
            you need us, if you know them.
          </p>
        </Field>
        <Field id={id("file")} label="Plans, drawings or site photos" optional span="sm:col-span-6">
          <input
            id={id("file")}
            name="file"
            type="file"
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx"
            className="mt-2 block w-full font-body text-sm text-black/65 file:mr-3 file:rounded-md file:border-0 file:bg-[#ececee] file:px-4 file:py-2.5 file:font-semibold file:text-black hover:file:bg-black/10"
          />
        </Field>
      </Group>

      <label className="mt-6 flex items-start gap-3 font-body text-xs leading-relaxed text-black/65">
        <input type="checkbox" name="consent" value="Yes" className="mt-0.5 h-4 w-4 shrink-0 accent-tnt-amber" />
        <span>
          By checking this box, I agree to receive conversational text
          messages from TNT Crane and Rigging related services. Reply STOP
          to opt-out at any time. For assistance, text HELP. Message and
          data rates may apply. Message frequency varies. Please view our
          Privacy Policy and Terms &amp; Conditions for more information.
        </span>
      </label>

      <Button type="submit" variant="primary" className="mt-6 w-full justify-center py-3.5 text-base!">
        {status === "submitting" ? "Sending…" : "Request a Quote"}
      </Button>

      {(status === "not-configured" || status === "failed") && (
        <div role="alert" className="mt-6 rounded-lg border border-tnt-maroon/40 bg-tnt-maroon/[0.04] p-5">
          <p className="font-body text-base font-bold text-tnt-maroon">Your request was not sent</p>
          <p className="mt-2 font-body text-sm leading-relaxed text-black/75">
            {status === "failed"
              ? "Something went wrong on our side. Your details are still in the form, so you can try again or reach us directly."
              : "Online requests aren’t connected yet. Your details are still in the form, so you can email them to us or call."}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button href={mailto} variant="primary" arrow={false}>Email these details</Button>
            <Button href="tel:+18007992505" variant="secondary" arrow={false}>Call 1-800-799-2505</Button>
          </div>
        </div>
      )}
    </form>
  );
}
