import fs from "node:fs";
import path from "node:path";

const DEFAULT_NOTIFY = "ninalaser73@gmail.com";
const dataDir = path.resolve("data");
const bookingsFile = path.join(dataDir, "bookings.json");
const settingsFile = path.join(dataDir, "inbox-settings.json");

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2));
}

function readSettings() {
  const saved = readJson(settingsFile, {});
  return { notifyEmail: saved.notifyEmail ?? DEFAULT_NOTIFY };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error("Booking is too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Could not read the booking"));
      }
    });
    req.on("error", reject);
  });
}

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}

function cleanLead(body) {
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim();
  const phone = String(body.phone || "").trim();
  if (name.length < 2) throw new Error("Name is required");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Email is required");
  if (phone.replace(/\D/g, "").length < 10) throw new Error("Phone is required");
  return {
    name,
    email,
    phone,
    when: String(body.when || "").trim(),
    status: body.when ? "Confirmed" : "Requested",
  };
}

async function forwardBooking(booking, to, origin) {
  if (!to) return { emailedTo: "", emailNote: "Saved in the inbox. No notification email is set yet." };
  const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(to)}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Origin: origin,
      Referer: `${origin}/`,
    },
    body: JSON.stringify({
      name: booking.name,
      email: booking.email,
      phone: booking.phone,
      appointment: booking.when || "Not chosen yet",
      status: booking.status,
      _subject: `New laser booking — ${booking.name}`,
      _template: "table",
      _captcha: "false",
      _replyto: booking.email,
    }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === "false" || payload.success === false) {
    const message = payload.message || "The email service did not accept this booking.";
    return { emailedTo: "", emailNote: message };
  }
  return {
    emailedTo: to,
    emailNote: payload.message || `Sent to ${to}`,
  };
}

async function saveBooking(body, origin) {
  const bookings = readJson(bookingsFile, []);
  const settings = readSettings();
  const now = new Date().toISOString();
  let booking;

  if (body.id) {
    const index = bookings.findIndex((item) => item.id === body.id);
    if (index === -1) throw new Error("Booking was not found");
    const when = String(body.when || bookings[index].when || "").trim();
    booking = {
      ...bookings[index],
      when,
      status: when ? "Confirmed" : bookings[index].status,
      updatedAt: now,
    };
    bookings[index] = booking;
  } else {
    const lead = cleanLead(body);
    booking = {
      id: `bk_${Date.now()}`,
      ...lead,
      createdAt: now,
      updatedAt: now,
      emailedTo: "",
      emailNote: "",
    };
    bookings.unshift(booking);
  }

  const notifyEmail = String(settings.notifyEmail || "").trim();
  if (!booking.when) {
    booking.emailedTo = "";
    booking.emailNote = "Saved in the inbox. Appointment not chosen yet.";
  } else {
    try {
      const delivery = await forwardBooking(booking, notifyEmail, origin);
      booking.emailedTo = delivery.emailedTo;
      booking.emailNote = delivery.emailNote;
    } catch (error) {
      booking.emailedTo = "";
      booking.emailNote = error.message || "Could not send the email copy.";
    }
  }

  if (body.id) {
    const index = bookings.findIndex((item) => item.id === booking.id);
    bookings[index] = booking;
  } else {
    bookings[0] = booking;
  }
  writeJson(bookingsFile, bookings);
  return booking;
}

function attach(server) {
  server.middlewares.use((req, res, next) => {
    const url = req.url?.split("?")[0];
    if (url !== "/api/bookings" && url !== "/api/inbox-settings") {
      next();
      return;
    }

    const run = async () => {
      if (url === "/api/inbox-settings" && req.method === "GET") {
        send(res, 200, readSettings());
        return;
      }
      if (url === "/api/inbox-settings" && req.method === "PUT") {
        const body = await readBody(req);
        const notifyEmail = String(body.notifyEmail || "").trim();
        if (notifyEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notifyEmail)) {
          throw new Error("Enter a valid email address");
        }
        const settings = { notifyEmail };
        writeJson(settingsFile, settings);
        send(res, 200, settings);
        return;
      }
      if (url === "/api/bookings" && req.method === "GET") {
        send(res, 200, readJson(bookingsFile, []));
        return;
      }
      if (url === "/api/bookings" && req.method === "POST") {
        const body = await readBody(req);
        const host = req.headers.host || "localhost:5174";
        const origin = `${req.headers["x-forwarded-proto"] || "http"}://${host}`;
        send(res, 200, await saveBooking(body, origin));
        return;
      }
      send(res, 405, { error: "Method not allowed" });
    };

    run().catch((error) => {
      if (!res.headersSent) send(res, 400, { error: error.message || "Could not save the booking" });
    });
  });
}

export function inboxPlugin() {
  return {
    name: "booking-inbox",
    configureServer: attach,
    configurePreviewServer: attach,
  };
}
