import { createServer, type Server, type Socket } from "node:net";
import { expect, test, type Page } from "@playwright/test";

/** Must match SMTP_PORT in playwright.config.ts. */
const SMTP_PORT = 4398;

/** A mail server that accepts everything and keeps what it received. */
async function startMailServer(received: string[]) {
  const sockets = new Set<Socket>();
  const server: Server = createServer((socket) => {
    sockets.add(socket);
    let inMessage = false;
    let buffer = "";
    socket.on("error", () => {});
    socket.write("220 test\r\n");
    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      for (;;) {
        const end = inMessage ? "\r\n.\r\n" : "\r\n";
        const index = buffer.indexOf(end);
        if (index === -1) return;
        const part = buffer.slice(0, index);
        buffer = buffer.slice(index + end.length);
        if (inMessage) {
          received.push(part);
          inMessage = false;
          socket.write("250 stored\r\n");
        } else if (/^DATA/i.test(part)) {
          inMessage = true;
          socket.write("354 go on\r\n");
        } else {
          socket.write(/^QUIT/i.test(part) ? "221 bye\r\n" : "250 ok\r\n");
        }
      }
    });
  });
  await new Promise<void>((resolve) =>
    server.listen(SMTP_PORT, "127.0.0.1", resolve),
  );
  return () =>
    new Promise<void>((resolve) => {
      for (const socket of sockets) socket.destroy();
      server.close(() => resolve());
    });
}

async function fillIn(page: Page) {
  await page.locator("#enquiry-name").fill("Asha Rao");
  await page.locator("#enquiry-email").fill("asha@school.org");
  await page.locator("#enquiry-message").fill("Can you visit our school?");
  await page.getByRole("checkbox").check();
}

const submit = (page: Page) =>
  page.getByRole("button", { name: "Send message" }).click();

// One mail server on one port, so these run one after another.
test.describe.configure({ mode: "serial" });

test("a programme's enquiry reaches the company mailbox", async ({ page }) => {
  const received: string[] = [];
  const stop = await startMailServer(received);
  try {
    await page.goto("/programmes/test-programme");
    await page.getByRole("link", { name: "Ask about this programme" }).click();
    await expect(page.getByLabel("What is it about?")).toHaveValue(
      "test-programme",
    );
    await fillIn(page);
    await submit(page);
    await expect(page.getByRole("status").first()).toContainText(
      "Your message has been sent",
    );
    expect(received).toHaveLength(1);
    expect(received[0]).toContain("To: contact@sredsol.com");
    expect(received[0]).toContain("Reply-To: asha@school.org");
    expect(received[0]).toContain("Programme: Test Workshop");
    expect(received[0]).toContain("Can you visit our school?");
  } finally {
    await stop();
  }
});

test("a school can ask for a proposal", async ({ page }) => {
  const received: string[] = [];
  const stop = await startMailServer(received);
  try {
    await page.goto("/contact");
    await expect(page.getByLabel("Grades")).toBeHidden();
    await page.goto("/for-schools");
    await page
      .locator("main")
      .getByRole("link", { name: "Request a proposal" })
      .first()
      .click();
    await page.getByLabel("Grades").fill("6 to 8");
    await fillIn(page);
    await submit(page);
    await expect(page.getByRole("status").first()).toContainText(
      "Your message has been sent",
    );
    expect(received[0]).toContain("About: LearningOS for schools");
    expect(received[0]).toContain("Grades: 6 to 8");
    expect(received[0]).not.toContain("Student devices:");
  } finally {
    await stop();
  }
});

test("a failed delivery says so and keeps the text", async ({ page }) => {
  await page.goto("/contact");
  await fillIn(page);
  await submit(page);
  await expect(page.getByRole("alert")).toContainText("wasn't sent");
  await expect(page.getByText("has been sent")).toHaveCount(0);
  await expect(page.locator("#enquiry-message")).toHaveValue(
    "Can you visit our school?",
  );
});

test("the server checks the form, even without the browser's help", async ({
  page,
  request,
}) => {
  await page.goto("/contact");
  await page.locator(".enquiry__form").evaluate((form: HTMLFormElement) => {
    form.noValidate = true;
  });
  await page.locator("#enquiry-name").fill("Asha Rao");
  await submit(page);
  await expect(page.getByText("Write your message.")).toBeVisible();
  await expect(page.locator("#enquiry-name")).toHaveValue("Asha Rao");

  const foreign = await request.post("/contact", {
    headers: { Origin: "https://evil.test" },
    form: { name: "x" },
  });
  expect(foreign.status()).toBe(403);
});
