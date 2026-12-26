/** Checks and formats messages from the enquiry form on /contact. */

export interface Topic {
  value: string;
  label: string;
}

/** Proposal requests; the form asks for school details with this topic. */
export const SCHOOL_TOPIC = "school";

/** Published programmes are added to these on the page. */
export const TOPICS: Topic[] = [
  { value: SCHOOL_TOPIC, label: "LearningOS for schools" },
  { value: "general", label: "General question" },
  { value: "partnership", label: "Partnership" },
  { value: "research", label: "Research" },
  { value: "studios", label: "Studios and tools" },
  { value: "upcoming", label: "Upcoming services" },
];

export const LIMITS = {
  name: 100,
  email: 200,
  organisation: 150,
  role: 100,
  grades: 100,
  learners: 100,
  devices: 150,
  subjects: 200,
  message: 5000,
} as const;

/** Optional details for a proposal. None of them ask about a student. */
export const SCHOOL_FIELDS = [
  { name: "role", label: "Your role" },
  { name: "grades", label: "Grades" },
  { name: "learners", label: "Number of learners" },
  { name: "devices", label: "Student devices" },
  { name: "subjects", label: "Subjects of interest" },
] as const;

/** Far above the longest valid form, so real messages are never cut off. */
export const MAX_BODY_BYTES = 100_000;

type SchoolField = (typeof SCHOOL_FIELDS)[number]["name"];

export interface Enquiry extends Record<SchoolField, string> {
  name: string;
  email: string;
  organisation: string;
  topic: string;
  message: string;
  privacy: boolean;
}

export type EnquiryErrors = Partial<Record<keyof Enquiry, string>>;

export const EMPTY_ENQUIRY: Enquiry = {
  name: "",
  email: "",
  organisation: "",
  role: "",
  grades: "",
  learners: "",
  devices: "",
  subjects: "",
  topic: "general",
  message: "",
  privacy: false,
};

/** Single-line fields end up in mail headers, so they must stay on one line. */
const line = (value: unknown) =>
  typeof value === "string"
    ? // eslint-disable-next-line no-control-regex
      value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim()
    : "";

export function parseEnquiry(
  form: FormData,
  topics: Topic[],
): { enquiry: Enquiry; errors: EnquiryErrors; isBot: boolean } {
  const message = form.get("message");
  const topic = line(form.get("topic"));
  const enquiry: Enquiry = {
    ...EMPTY_ENQUIRY,
    name: line(form.get("name")),
    email: line(form.get("email")),
    organisation: line(form.get("organisation")),
    topic,
    message:
      // Forms send line breaks as two characters; the browser counts one.
      typeof message === "string" ? message.replace(/\r\n?/g, "\n").trim() : "",
    privacy: form.get("privacy") !== null,
  };
  // Hidden for other topics, so anything left in them was not meant to be sent.
  if (topic === SCHOOL_TOPIC) {
    for (const { name } of SCHOOL_FIELDS) enquiry[name] = line(form.get(name));
  }

  const errors: EnquiryErrors = {};
  if (!enquiry.name) errors.name = "Enter your name.";
  if (!/^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/.test(enquiry.email)) {
    errors.email = "Enter an email address, such as name@school.org.";
  }
  if (!topics.some(({ value }) => value === enquiry.topic)) {
    errors.topic = "Choose what your message is about.";
  }
  if (!enquiry.message) errors.message = "Write your message.";
  if (!enquiry.privacy) {
    errors.privacy = "Confirm that you have read the privacy page.";
  }
  for (const [field, max] of Object.entries(LIMITS)) {
    const key = field as keyof typeof LIMITS;
    if (enquiry[key].length > max) {
      errors[key] = `Use ${max} characters or fewer.`;
    }
  }

  // People never see this field; programs that fill in every field do.
  return { enquiry, errors, isBot: line(form.get("website")) !== "" };
}

export function formatEnquiry(enquiry: Enquiry, topicLabel: string) {
  return {
    subject: `Website enquiry: ${topicLabel} (${enquiry.name})`,
    replyTo: enquiry.email,
    text: [
      `Name: ${enquiry.name}`,
      `Email: ${enquiry.email}`,
      `Organisation: ${enquiry.organisation || "not given"}`,
      `About: ${topicLabel}`,
      ...SCHOOL_FIELDS.filter(({ name }) => enquiry[name]).map(
        ({ name, label }) => `${label}: ${enquiry[name]}`,
      ),
      "",
      enquiry.message,
      "",
      "--",
      "Sent from the enquiry form. Reply to this email to answer the sender.",
    ].join("\n"),
  };
}

/**
 * True when the form was sent from this site. EmDash turns off Astro's own
 * check, so without this other websites could post to the form.
 */
export function isOwnForm(headers: Headers, hostname: string): boolean {
  const origin = headers.get("origin");
  if (!origin || !URL.canParse(origin)) return false;
  return new URL(origin).hostname === hostname;
}

/**
 * Address of the visitor. The proxy appends the address it saw as the last
 * entry; anything before that comes from the visitor and can be made up.
 */
export function visitorAddress(headers: Headers, socketAddress: string) {
  return (
    headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || socketAddress
  );
}

/** Allows `max` events per key in any period of `windowMs`. Kept in memory only. */
export function createRateLimiter(max: number, windowMs: number) {
  const events = new Map<string, number[]>();
  return (key: string, now = Date.now()): boolean => {
    for (const [other, times] of events) {
      const recent = times.filter((time) => now - time < windowMs);
      if (recent.length > 0) events.set(other, recent);
      else events.delete(other);
    }
    const times = events.get(key) ?? [];
    if (times.length >= max) return false;
    events.set(key, [...times, now]);
    return true;
  };
}

/** Shared by all requests, so these are created once and not in the page. */
const TEN_MINUTES = 10 * 60_000;
export const allowVisitor = createRateLimiter(5, TEN_MINUTES);
/** Protects the company mailbox when many addresses send at once. */
export const allowOverall = createRateLimiter(50, TEN_MINUTES);
