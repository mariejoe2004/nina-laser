import { useEffect, useMemo, useRef, useState } from "react";
import "./laser.css";

const NOTIFY_EMAIL = "ninalaser73@gmail.com";

async function postJson(url, body, method = "POST") {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Could not save the booking");
  return payload;
}

async function saveBooking(booking) {
  try {
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(booking),
    });
    if (response.ok) return await response.json();
  } catch {
    // The public site has no local inbox. Email is the record.
  }
  return null;
}

async function emailBooking(booking) {
  const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(NOTIFY_EMAIL)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      name: booking.name,
      email: booking.email,
      phone: booking.phone,
      appointment: booking.when || "Not chosen yet",
      _subject: `New laser booking — ${booking.name}`,
      _template: "table",
      _captcha: "false",
      _replyto: booking.email,
    }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === "false" || payload.success === false) {
    const message = /activat/i.test(payload.message || "")
      ? `Open ${NOTIFY_EMAIL} and click the Activate Form link, then try the booking again.`
      : payload.message || "Could not send the booking email.";
    throw new Error(message);
  }
}

const LOGO =
  "https://yaprwvhjundgokvqsccd.supabase.co/storage/v1/object/public/clinic-assets/80a4e54e-7515-41cf-963c-d07610b63e68/logo/1794487858731.png";
const VIDEO =
  "https://yaprwvhjundgokvqsccd.supabase.co/storage/v1/object/public/clinic-assets/80a4e54e-7515-41cf-963c-d07610b63e68/video/1794487915968-h264.mp4";
const POSTER =
  "https://yaprwvhjundgokvqsccd.supabase.co/storage/v1/object/public/clinic-assets/80a4e54e-7515-41cf-963c-d07610b63e68/video/1794487915968-poster.webp";
const BODY =
  "https://aga-funnel-studio.vercel.app/api/page-code/assets/lhr-body-24c8929f6dcfea38.png";
const PHONE = "613-715-2456";
const PHONE_HREF = "tel:613-715-2456";
const ADDRESS = "2559 Innes Road, Unit 10, Gloucester, ON K1B 4C5, Canada";
const MAP_Q = encodeURIComponent(ADDRESS);
const DIRECTIONS = `https://www.google.com/maps/search/?api=1&query=${MAP_Q}`;

const TIERS = [
  { id: "small", label: "Small areas", areas: ["Chin", "Hands/Fingers", "Sideburns", "Areolas", "Upper Lip"] },
  { id: "medium", label: "Medium areas", areas: ["Underarms", "Happy Trail", "Front of Neck", "Back of Neck", "Bikini Line"] },
  { id: "large", label: "Large areas", areas: ["Brazilian", "Full Face", "Lower Center Back", "Lower Arms"] },
];

const COMBOS = [
  { id: "3s", dots: 3, label: "3 Small Areas", test: (c) => c.small === 3 && c.medium === 0 && c.large === 0 },
  { id: "ms", dots: 2, label: "1 Medium Area + 1 Small Area", test: (c) => c.small === 1 && c.medium === 1 && c.large === 0 },
  { id: "1l", dots: 1, label: "1 Large Area", test: (c) => c.small === 0 && c.medium === 0 && c.large === 1 },
];

const INCLUDED = [
  "12 Months of Unlimited Laser Hair Removal Sessions",
  "Initial Laser Hair Removal Consultation",
  "Personalised Treatment Plan",
];

const PAIRS = [
  {
    before:
      "https://yaprwvhjundgokvqsccd.supabase.co/storage/v1/object/public/clinic-assets/80a4e54e-7515-41cf-963c-d07610b63e68/before_after/split/combined_1794487866670-before.jpg",
    after:
      "https://yaprwvhjundgokvqsccd.supabase.co/storage/v1/object/public/clinic-assets/80a4e54e-7515-41cf-963c-d07610b63e68/before_after/split/combined_1794487866670-after.jpg",
  },
  {
    before:
      "https://yaprwvhjundgokvqsccd.supabase.co/storage/v1/object/public/clinic-assets/80a4e54e-7515-41cf-963c-d07610b63e68/before_after/split/combined_1794487908704-before.jpg",
    after:
      "https://yaprwvhjundgokvqsccd.supabase.co/storage/v1/object/public/clinic-assets/80a4e54e-7515-41cf-963c-d07610b63e68/before_after/split/combined_1794487908704-after.jpg",
  },
];

const REVIEWS = [
  { name: "Erica L.", letter: "E", text: "I used to have to shave every second day. Now, the hairs come in thin and extremely sparse. I would recommend her to anyone. I'm so happy with my results. She's truly amazing." },
  { name: "Dima C.", letter: "D", text: "Nina is an amazing, friendly, welcoming person, she is very efficient and professional in her job. She always goes above and beyond to make her customers happy. She always provide me with the best service even more than…" },
  { name: "Sara D.", letter: "S", text: "Nina is the sweetest she makes sure you are comfortable. She is also very professional. The place is very clean and cozy. I get laser hair removal treatment at her clinic and I am very happy with the results so far. She…" },
  { name: "Gina", letter: "G", text: "Nina is very professional and kind. She truly cares about her customers. I went here for 6 sessions and Nina was very comforting as it was my first time getting laser hair removal done. My results are wonderful and my…" },
  { name: "Taya T.", letter: "T", text: "The sweetest lady and the best prices!! Nina is very friendly and welcoming and creates an overall pleasant environment so it's very relaxing when you go with her. I've been going to her for a year and a half now and the…" },
  { name: "Anonymous", letter: "A", text: "Nina is the absolute best! She's honest, caring and wants the best results for her clients. She requests for pictures of progress made." },
];

const COMPARE = [
  ["Downtime", "Mild redness, typically fades same day", "None, but required every 2–6 weeks"],
  ["Results Duration", "Long-lasting reduction after completing sessions", "Regrowth within days to weeks"],
  ["Pain Level", "Mild — manageable with proper technique", "Waxing can be painful; shaving causes nicks and irritation"],
  ["Skin Quality Improvement", "Finer, sparser regrowth over time", "No improvement — repeat irritation common"],
  ["Specialist-Led Protocol", "Personalised plan per patient", "No professional guidance involved"],
];

const STEPS = [
  ["Claim your spot now", "Fill out the short form to claim this offer, then choose your appointment time."],
  ["Free specialist consultation", "Your specialist will assess your skin and hair type, confirm you're a candidate, and walk you through exactly what Laser Hair Removal will do for you — no pressure, no obligation."],
  ["Your Laser Hair Removal", "A handheld laser device is passed over your treatment area, targeting hair follicles with gentle pulses of light — most patients describe it as a mild snapping sensation. Sessions are typically scheduled 6 weeks apart to align with your natural hair growth cycle, and you can return to normal activity right after."],
  ["See your results", "Hair follicles gradually stop producing new growth in the weeks following each session, with most patients noticing noticeably finer and sparser regrowth over their 12-month programme. Results vary by individual, and your specialist will advise on what to expect based on your hair and skin type."],
];

const FAQS = [
  ["Is Laser Hair Removal painful?", "Most patients describe the sensation as a mild snapping or warmth — tolerable for the vast majority. Sensitivity varies by individual and the area being treated, so your specialist will adjust the settings to keep you comfortable throughout."],
  ["How long does it take to see results?", "Most patients begin to notice finer and sparser regrowth after the first few sessions. Typically, the most visible reduction becomes apparent after several consistent treatments spaced 6 weeks apart — your individual hair growth cycle plays a big role."],
  ["What is the downtime after Laser Hair Removal?", "Most patients experience mild redness or slight sensitivity in the treated area for a few hours after their session. You can return to your normal daily activities right away — just follow any aftercare guidance your specialist provides."],
  ["How many sessions will I need?", "Hair grows in cycles, so multiple sessions are needed to address all follicles at the right stage. That's exactly why this 12-month unlimited package is structured the way it is — your specialist will personalise the schedule to your hair growth pattern."],
  ["Is Laser Hair Removal right for me?", "The best way to know is a free consultation with your specialist, who will assess your skin tone, hair colour, and treatment area to confirm candidacy. Most adults in good general health are suitable candidates, but your specialist's assessment is the definitive guide."],
  ["How is 12 months of unlimited sessions different from a standard package?", "With an unlimited 12-month membership, you're not capped at a fixed number of sessions — you attend as many as your hair growth cycle calls for, scheduled approximately every 6 weeks. This approach means your treatment adapts to you rather than stopping before the job is done."],
];

const SLOTS = ["10:00 AM", "11:30 AM", "1:00 PM", "2:30 PM", "4:00 PM", "5:30 PM"];

function upcomingDays() {
  const days = [];
  const start = new Date();
  start.setHours(12, 0, 0, 0);
  for (let i = 1; days.length < 5 && i < 21; i += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    if (date.getDay() === 0) continue;
    days.push(date);
  }
  return days;
}

function dayLabel(date) {
  return {
    week: date.toLocaleDateString("en-US", { weekday: "short" }),
    rest: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    full: date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }),
  };
}

function PhoneIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 3.5h2.2l1.2 3-1.6 1a12.5 12.5 0 0 0 5.7 5.7l1-1.6 3 1.2V18a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4 6.7 2 2 0 0 1 6 4.5h1Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="10" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 10V8a4 4 0 0 1 8 0v2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function GoogleMark() {
  return (
    <span className="gmark">
      <svg width="13" height="13" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-1 2.9-3.1 5.2-5.9 6.5l6.3 5.3C38.2 37.3 44 32 44 24c0-1.2-.1-2.3-.4-3.5z" />
      </svg>
      Google
    </span>
  );
}

function ReviewCard({ review }) {
  return (
    <article className="tcard">
      <div>
        <span className="stars" aria-label="5 stars">★★★★★</span>
        <GoogleMark />
      </div>
      <p>{review.text}</p>
      <div className="who">
        <span className="avatar">{review.letter}</span>
        {review.name}
      </div>
    </article>
  );
}

function Header({ compact, onClaim, onHome }) {
  return (
    <header className="deskbar">
      <div className="deskbar-in">
        <button className="brand" onClick={onHome} type="button">
          <img src={LOGO} alt="" />
          {compact ? (
            <strong>Claim this offer</strong>
          ) : (
            <span className="brand-copy">
              <strong>Nina's Laser Hair Removal</strong>
              <span>Where Beauty Meets Confidence.</span>
            </span>
          )}
        </button>
        <div className="deskbar-actions">
          {!compact && (
            <a className="phone-link" href={PHONE_HREF}>
              <PhoneIcon />
              <span>{PHONE}</span>
            </a>
          )}
          <button className={compact ? "btn btn-dark" : "btn btn-pill"} type="button" onClick={onClaim}>
            Claim this offer
          </button>
        </div>
      </div>
    </header>
  );
}

function OfferForm({ onBook }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", consent: false });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(null);

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Enter a valid email.";
    if (form.phone.replace(/\D/g, "").length < 10) next.phone = "Enter a phone number.";
    if (!form.consent) next.consent = "Please agree so we can confirm your visit.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      await onBook({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() });
    } catch (error) {
      setErrors({ form: error.message || "Couldn't save your details. Please try again." });
      setSaving(false);
    }
  }

  return (
    <aside className="offer-card" id="offer">
      <div className="offer-head">
        <strong>Claim this offer</strong>
        <div className="offer-price">
          <span className="now">$549</span>
          <span className="was">$3,600</span>
        </div>
      </div>
      <form className="offer-body" onSubmit={submit} noValidate>
        <p className="form-sub">Share your details below. Choose an appointment time next.</p>
        <label className="field">
          <input
            ref={nameRef}
            placeholder="Full Name*"
            value={form.name}
            aria-label="Full name"
            className={errors.name ? "bad" : ""}
            onChange={(event) => set("name", event.target.value)}
          />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </label>
        <label className="field">
          <input
            placeholder="Email*"
            type="email"
            value={form.email}
            aria-label="Email"
            className={errors.email ? "bad" : ""}
            onChange={(event) => set("email", event.target.value)}
          />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </label>
        <label className="field">
          <input
            placeholder="Phone*"
            type="tel"
            value={form.phone}
            aria-label="Phone"
            className={errors.phone ? "bad" : ""}
            onChange={(event) => set("phone", event.target.value)}
          />
          {errors.phone && <p className="field-error">{errors.phone}</p>}
        </label>
        <label className="consent">
          <input type="checkbox" checked={form.consent} onChange={(event) => set("consent", event.target.checked)} />
          <span>
            I agree to receive calls and texts from Nina's Laser Hair Removal, including automated appointment, follow-up, and promotional messages. Consent is not required to purchase. Msg/data rates may apply. Msg frequency varies. Reply STOP to opt out, HELP for help. View <a href="#legal">Privacy Policy and Terms</a>.
          </span>
        </label>
        {errors.consent && <p className="field-error">{errors.consent}</p>}
        {errors.form && <p className="field-error">{errors.form}</p>}
        <button className="btn btn-block secure" type="submit" disabled={saving}>
          <LockIcon /> {saving ? "SAVING..." : "SECURE MY SPOT"}
        </button>
        <p className="form-fallback">
          Trouble loading? <button type="button" onClick={() => nameRef.current?.focus()}>Open the form</button>
        </p>
        <div className="trust-row">
          <span className="trust-ico">○</span>
          <span>Results vary. Candidacy confirmed at consultation.</span>
        </div>
        <div className="trust-row">
          <span className="trust-ico sq">□</span>
          <span>Free consultation. No obligation. No pressure.</span>
        </div>
      </form>
    </aside>
  );
}

function Landing({ onBook, videoRef }) {
  const [muted, setMuted] = useState(true);
  const [areas, setAreas] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  const counts = useMemo(() => {
    const tally = { small: 0, medium: 0, large: 0 };
    TIERS.forEach((tier) => {
      tally[tier.id] = tier.areas.filter((area) => areas.includes(area)).length;
    });
    return tally;
  }, [areas]);

  const matched = COMBOS.find((combo) => combo.test(counts));

  function toggleArea(area) {
    setAreas((prev) => (prev.includes(area) ? prev.filter((item) => item !== area) : [...prev, area]));
  }

  function toggleSound() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
    video.play().catch(() => {});
  }

  return (
    <main id="page-landing">
      <section className="hero">
        <div className="hero-grid">
          <div>
            <p className="eyebrow">New patient offer — Nina's Laser Hair Removal</p>
            <h1>
              Ready to Ditch the Razor?
              <span className="serif-i">Start Your Smooth Era.</span>
            </h1>
            <div className="hero-video">
              <video ref={videoRef} autoPlay muted loop playsInline poster={POSTER}>
                <source src={VIDEO} type="video/mp4" />
              </video>
              <button className="sound" type="button" onClick={toggleSound}>
                {muted ? "Tap for sound" : "Tap to mute"}
              </button>
            </div>
            <div className="hero-cta">
              <a className="btn" href="#offer">Claim this offer</a>
            </div>
            <p className="hero-copy">
              Unlimited Laser Hair Removal for 12 months, with treatments typically scheduled 6 weeks apart based on your hair growth cycle. Consultation and personalized treatment plan included, all for just $549!
            </p>
            <div className="highlight">
              Get 12 months of unlimited laser hair removal sessions plus a full consultation and personalised treatment plan — all for $549 (normally $3,600).
            </div>
            <div className="chips">
              <span className="chip"><i>✓</i> Secure booking</span>
              <span className="chip"><i>✓</i> 5.0-star rated</span>
              <span className="chip"><i>✓</i> No obligation</span>
            </div>
            <p className="rating-line"><b>5.0 ★ on Google</b> · Licensed professionals</p>
          </div>
          <OfferForm onBook={onBook} />
        </div>
      </section>

      <div className="price-bar">Offer price: $549.</div>

      <section className="section tint">
        <div className="wrap">
          <div className="sec-head">
            <div className="rule" />
            <p className="eyebrow c">What's included</p>
            <h2>What's included for $549</h2>
          </div>
          <div className="include-card">
            {INCLUDED.map((item) => (
              <div className="include-row" key={item}>
                <span><span className="check">✓</span> {item}</span>
                <em className="incl-badge">INCLUDED</em>
              </div>
            ))}
            <div className="include-foot">
              <small>Offer price</small>
              <strong>$549</strong>
            </div>
          </div>
          <div className="center">
            <a className="btn" href="#offer">Claim this offer</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-head">
            <div className="rule" />
            <h2>Customize Your Treatment Plan</h2>
            <p className="lede">Choose from the eligible areas below — pick a combination that fits your needs</p>
          </div>
          <div className="plan">
            <figure className="body-fig">
              <img src={BODY} alt="Treatment area guide" />
            </figure>
            <div>
              {TIERS.map((tier) => (
                <div className="tier" key={tier.id}>
                  <p>{tier.label.toUpperCase()}</p>
                  <div className="pills">
                    {tier.areas.map((area) => (
                      <button
                        key={area}
                        type="button"
                        className={areas.includes(area) ? "pill on" : "pill"}
                        aria-pressed={areas.includes(area)}
                        onClick={() => toggleArea(area)}
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="combos">
            {COMBOS.map((combo) => (
              <button
                key={combo.id}
                type="button"
                className={matched?.id === combo.id ? "combo on" : "combo"}
                onClick={() => {
                  document.getElementById("offer")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <span className="dots" aria-hidden="true">
                  {Array.from({ length: combo.dots }, (_, index) => <i key={index} />)}
                </span>
                <strong>{combo.label}</strong>
              </button>
            ))}
          </div>
          <p className="plan-note">
            {areas.length === 0
              ? "Select the areas you want treated. Your specialist confirms the plan at your visit."
              : matched
                ? `Your plan matches ${matched.label}.`
                : `Selected: ${areas.join(", ")}. Your specialist will confirm this mix at your visit.`}
          </p>
        </div>
      </section>

      <section className="section white">
        <div className="wrap">
          <div className="sec-head">
            <div className="rule" />
            <p className="eyebrow c">Results</p>
            <h2>See the difference</h2>
          </div>
          <div className="ba-stack">
            {PAIRS.map((pair) => (
              <div className="ba-card" key={pair.before}>
                <div className="ba-side">
                  <img src={pair.before} alt="Before laser hair removal" />
                  <span className="tag">BEFORE</span>
                </div>
                <div className="ba-side">
                  <img src={pair.after} alt="After laser hair removal" />
                  <span className="tag">AFTER</span>
                </div>
              </div>
            ))}
          </div>
          <div className="center">
            <a className="btn" href="#offer">Claim this offer</a>
          </div>
        </div>
      </section>

      <section className="section sand">
        <div className="wrap-mid">
          <div className="sec-head">
            <div className="rule" />
            <p className="eyebrow c">What patients say</p>
            <h2>Real experiences from real patients</h2>
            <p className="lede">5.0 · 48 verified reviews</p>
          </div>
          <div className="reviews">
            {REVIEWS.map((review) => <ReviewCard key={review.name} review={review} />)}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-head">
            <div className="rule" />
            <p className="eyebrow c">Honest comparison</p>
            <h2>Laser Hair Removal vs. the alternatives — an honest look</h2>
            <p className="lede">We want you to make an informed decision — here's how Laser Hair Removal compares to other options patients consider.</p>
          </div>
          <div className="compare">
            <div className="compare-head">
              <div />
              <div>NINA'S LASER HAIR REMOVAL</div>
              <div>WAXING / SHAVING</div>
            </div>
            {COMPARE.map((row) => (
              <div className="compare-row" key={row[0]}>
                <div>{row[0]}</div>
                <div>{row[1]}</div>
                <div>{row[2]}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section tint">
        <div className="wrap-mid">
          <div className="sec-head">
            <div className="rule" />
            <p className="eyebrow c">What happens next</p>
            <h2>What happens from here — four simple steps</h2>
          </div>
          <div className="steps">
            {STEPS.map(([title, copy], index) => (
              <article className="step" key={title}>
                <div className="num">{index + 1}</div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-head">
            <div className="rule" />
            <p className="eyebrow c">Common questions</p>
            <h2>Questions patients ask before booking Laser Hair Removal</h2>
          </div>
          <div className="faq">
            {FAQS.map(([question, answer], index) => {
              const open = openFaq === index;
              return (
                <div className="faq-item" key={question}>
                  <button className="faq-q" type="button" aria-expanded={open} onClick={() => setOpenFaq(open ? -1 : index)}>
                    {question}
                    <span>{open ? "–" : "+"}</span>
                  </button>
                  {open && <p className="faq-a">{answer}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section final">
        <div className="wrap sec-head">
          <div className="rule" />
          <p className="eyebrow c">One last thing</p>
          <h2>Still thinking it over? Laser Hair Removal changes everything.</h2>
          <div className="center">
            <a className="btn" href="#offer">Claim this offer</a>
          </div>
        </div>
      </section>
    </main>
  );
}

function Booking({ lead, onConfirm }) {
  const days = useMemo(() => upcomingDays(), []);
  const [dayIndex, setDayIndex] = useState(0);
  const [time, setTime] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const day = days[dayIndex];

  async function confirm() {
    setSaving(true);
    setSaveError("");
    try {
      await onConfirm({ ...lead, when: `${dayLabel(day).full} at ${time}` });
    } catch (error) {
      setSaveError(error.message || "We couldn't save this appointment. Please try again.");
      setSaving(false);
    }
  }

  return (
    <main>
      <nav className="bk-progress" aria-label="Booking progress">
        <span className="bk-step done"><span className="bk-dot" /> Request</span>
        <span className="bk-line" />
        <span className="bk-step active"><span className="bk-dot" /> Book</span>
        <span className="bk-line" />
        <span className="bk-step"><span className="bk-dot" /> Confirmed</span>
      </nav>
      <div className="bk-band">
        <p className="eyebrow c">Step 2 of 3</p>
        <h1>Choose your time</h1>
        <p className="sub">Choose an available appointment time below.</p>
        <div className="bk-pill">Ready to Ditch the Razor? — $549 (reg. $3,600)</div>
      </div>
      <div className="bk-cal">
        <div className="cal-card">
          <div className="day-row">
            {days.map((date, index) => {
              const label = dayLabel(date);
              return (
                <button key={label.full} type="button" className={index === dayIndex ? "day on" : "day"} onClick={() => { setDayIndex(index); setTime(""); }}>
                  <b>{label.week}</b>
                  <span>{label.rest}</span>
                </button>
              );
            })}
          </div>
          <div className="slots">
            {SLOTS.map((slot) => (
              <button key={slot} type="button" className={time === slot ? "slot on" : "slot"} onClick={() => setTime(slot)}>
                {slot}
              </button>
            ))}
          </div>
          <div className="center">
            <button
              className="btn btn-block"
              type="button"
              disabled={!time || saving}
              onClick={confirm}
            >
              {saving ? "Saving appointment..." : `Confirm ${time || "a time"}`}
            </button>
          </div>
          {saveError && <p className="field-error" style={{ textAlign: "center" }}>{saveError}</p>}
        </div>
      </div>
      <p className="bk-help" style={{ marginTop: 22 }}>Choose a time to finish booking.</p>
      <p className="bk-help">Can’t find a time? <a href={PHONE_HREF}>Call us</a></p>
    </main>
  );
}

function Thanks({ booking }) {
  return (
    <main>
      <nav className="bk-progress" aria-label="Booking progress">
        <span className="bk-step done"><span className="bk-dot" /> Request</span>
        <span className="bk-line" />
        <span className="bk-step done"><span className="bk-dot" /> Book</span>
        <span className="bk-line" />
        <span className="bk-step active"><span className="bk-dot" /> Confirmed</span>
      </nav>
      <div className="bk-band">
        <p className="eyebrow c">You're all set</p>
        <h1>You're confirmed</h1>
        <p className="sub">
          We'll send a text to {booking.phone} to confirm your Laser Hair Removal consultation{booking.when ? ` on ${booking.when}` : ""}. See you soon, {booking.name.split(" ")[0]}.
        </p>
        <div className="actions-row">
          <a className="btn" href={DIRECTIONS} target="_blank" rel="noreferrer">Get directions</a>
          <a className="btn" href={PHONE_HREF}>Save our number</a>
          <a className="btn btn-dark" href={PHONE_HREF}>Call us</a>
        </div>
      </div>
      <section className="section">
        <div className="wrap">
          <div className="sec-head">
            <h2>Here's what happens next</h2>
          </div>
          <div className="next-grid">
            <article>
              <span>01</span>
              <h3>Watch for our text</h3>
              <p>You'll get a confirmation by text and a reminder before your visit.</p>
            </article>
            <article>
              <span>02</span>
              <h3>Save our number</h3>
              <p>Add us to your contacts so you don't miss the confirmation.</p>
            </article>
            <article>
              <span>03</span>
              <h3>Come as you are</h3>
              <p>Follow the clinic's preparation instructions before your visit.</p>
            </article>
          </div>
        </div>
      </section>
      <section className="section sand">
        <div className="quote-single">
          <ReviewCard review={REVIEWS[0]} />
        </div>
      </section>
    </main>
  );
}

function SiteFooter() {
  return (
    <>
      <section className="section tint">
        <div className="wrap loc">
          <div>
            <h3>Nina's Laser Hair Removal</h3>
            <p>{ADDRESS}</p>
            <p><a href={PHONE_HREF}>{PHONE}</a></p>
            <a className="dir" href={DIRECTIONS} target="_blank" rel="noreferrer">Get directions</a>
          </div>
          <iframe
            className="map"
            title="Map"
            src={`https://maps.google.com/maps?q=${MAP_Q}&z=15&output=embed`}
          />
        </div>
      </section>
      <section className="section phone">
        <div className="wrap">
          <h3>Prefer to talk? Call us</h3>
          <a className="big" href={PHONE_HREF}>{PHONE}</a>
          <a className="btn btn-dark" href={PHONE_HREF}>Call now</a>
        </div>
      </section>
      <footer className="foot" id="legal">
        <div className="wrap">
          <div className="foot-brand">
            <img src={LOGO} alt="" />
            Nina's Laser Hair Removal
          </div>
          <p>
            By submitting this form, you consent to receive marketing calls and texts from Nina's Laser Hair Removal. Consent is not a condition of purchase. Message and data rates may apply. Reply STOP to opt out.
          </p>
          <p className="copy">
            © {new Date().getFullYear()} Nina's Laser Hair Removal.
            {" · "}
            <a href="#inbox">Staff inbox</a>
          </p>
        </div>
      </footer>
    </>
  );
}

function formatWhen(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function Inbox({ onHome }) {
  const [bookings, setBookings] = useState([]);
  const [notifyEmail, setNotifyEmail] = useState("");
  const [savedEmail, setSavedEmail] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const [bookingsResponse, settingsResponse] = await Promise.all([
      fetch("/api/bookings"),
      fetch("/api/inbox-settings"),
    ]);
    if (bookingsResponse.status === 404) {
      setBookings([]);
      setNotifyEmail(NOTIFY_EMAIL);
      setSavedEmail(NOTIFY_EMAIL);
      setStatus(`This public site emails every booking to ${NOTIFY_EMAIL}.`);
      return;
    }
    if (!bookingsResponse.ok || !settingsResponse.ok) throw new Error("The inbox could not be loaded.");
    const rows = await bookingsResponse.json();
    const settings = await settingsResponse.json();
    setBookings(Array.isArray(rows) ? rows : []);
    setNotifyEmail(settings.notifyEmail || "");
    setSavedEmail(settings.notifyEmail || "");
  }

  useEffect(() => {
    load().catch(() => setError("The inbox could not be loaded."));
  }, []);

  async function saveEmail(event) {
    event.preventDefault();
    setError("");
    setStatus("");
    try {
      const settings = await postJson("/api/inbox-settings", { notifyEmail }, "PUT");
      setSavedEmail(settings.notifyEmail || "");
      setStatus(settings.notifyEmail ? `New bookings will also be emailed to ${settings.notifyEmail}.` : "Email copies are off. Bookings still stay in this inbox.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="section">
      <div className="wrap">
        <div className="sec-head">
          <div className="rule" />
          <p className="eyebrow c">Staff</p>
          <h2>Booking inbox</h2>
          <p className="lede">Every name, email, phone, and appointment is saved here on this computer.</p>
        </div>
        <form className="notify" onSubmit={saveEmail}>
          <label>
            Also email each booking to
            <input
              type="email"
              placeholder="you@email.com"
              value={notifyEmail}
              onChange={(event) => setNotifyEmail(event.target.value)}
            />
          </label>
          <button className="btn" type="submit">Save</button>
        </form>
        {status && <p className="plan-note">{status}</p>}
        {error && <p className="field-error" style={{ textAlign: "center" }}>{error}</p>}
        {savedEmail && (
          <p className="plan-note">The first time you use a new address, check that inbox for a confirmation from FormSubmit and click it. Until you do, copies wait and bookings still appear here.</p>
        )}
        {bookings.length === 0 ? (
          <p className="plan-note">No bookings yet.</p>
        ) : (
          <div className="inbox-list">
            {bookings.map((item) => (
              <article className="inbox-card" key={item.id}>
                <header>
                  <strong>{item.name}</strong>
                  <span>{item.status}</span>
                </header>
                <p><a href={`mailto:${item.email}`}>{item.email}</a></p>
                <p><a href={`tel:${item.phone}`}>{item.phone}</a></p>
                <p>{item.when || "Appointment not chosen yet"}</p>
                <p className="inbox-meta">
                  Received {formatWhen(item.createdAt)}
                  {item.emailNote ? ` · ${item.emailNote}` : ""}
                </p>
              </article>
            ))}
          </div>
        )}
        <div className="center">
          <button className="btn" type="button" onClick={onHome}>Back to the offer</button>
        </div>
      </div>
    </main>
  );
}

export default function LaserSite() {
  const [page, setPage] = useState(() => (window.location.hash === "#inbox" ? "inbox" : "landing"));
  const [lead, setLead] = useState(null);
  const [booking, setBooking] = useState(null);
  const [compact, setCompact] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === "#inbox") setPage("inbox");
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  function goHome() {
    if (window.location.hash) window.location.hash = "";
    setPage("landing");
  }

  function claim() {
    if (page !== "landing") {
      goHome();
      setTimeout(() => document.getElementById("offer")?.scrollIntoView({ behavior: "smooth" }), 50);
      return;
    }
    document.getElementById("offer")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      <Header compact={compact && page === "landing"} onClaim={claim} onHome={goHome} />
      {page === "landing" && (
        <Landing
          videoRef={videoRef}
          onBook={async (next) => {
            const saved = await saveBooking(next);
            setLead({ ...next, id: saved?.id });
            setPage("booking");
          }}
        />
      )}
      {page === "booking" && lead && (
        <Booking
          lead={lead}
          onConfirm={async (next) => {
            const saved = next.id ? await saveBooking({ id: next.id, when: next.when }) : null;
            if (!saved) await emailBooking(next);
            setBooking({ ...next, ...(saved || {}) });
            setPage("thanks");
          }}
        />
      )}
      {page === "thanks" && booking && <Thanks booking={booking} />}
      {page === "inbox" && <Inbox onHome={goHome} />}
      <SiteFooter />
    </>
  );
}
