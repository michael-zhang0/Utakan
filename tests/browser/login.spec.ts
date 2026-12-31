import { expect, test } from "@playwright/test";
import {
  accounts,
  choosePassword,
  createAccount,
  emails,
  expectSignedIn,
  expectSignInPage,
  expirePass,
  formAlert,
  linkFromEmail,
  password,
  sessionCookies,
  signIn,
  startFresh,
  stranger,
} from "./helpers";
import {
  incompleteUrl,
  ownerEmail,
  publishableKey,
  secretKey,
  supabaseUrl,
  unreachableUrl,
} from "./local-supabase";

const linkOnItsWay = /If this is the owner’s email, a link is on its way/;

test.beforeEach(startFresh);

test.describe("strangers", () => {
  for (const path of [
    "/",
    "/learn",
    "/known",
    "/settings",
    "/songs/1",
    "/anything.json",
  ]) {
    test(`are sent from ${path} to sign-in`, async ({ page }) => {
      await page.goto(path);

      await expectSignInPage(page);
      expect(new URL(page.url()).pathname).toBe("/sign-in");
    });
  }

  test("cannot get in with a cookie they made up", async ({
    page,
    context,
  }) => {
    const pass = [{ alg: "none" }, { email: ownerEmail, exp: 4102444800 }]
      .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url"))
      .join(".");
    const session = JSON.stringify({
      access_token: `${pass}.x`,
      refresh_token: "x",
      expires_at: 4102444800,
      user: { email: ownerEmail },
    });
    await context.addCookies([
      {
        name: "utakan-session",
        value: `base64-${Buffer.from(session).toString("base64url")}`,
        domain: "localhost",
        path: "/",
      },
    ]);

    await page.goto("/");

    await expectSignInPage(page);
  });

  test("cannot sign up by asking Supabase directly", async () => {
    const { data, error } = await stranger.auth.signUp({
      email: "stranger@example.com",
      password,
    });

    expect(error?.code).toBe("signup_disabled");
    expect(data.user).toBeNull();
    expect(await accounts()).toHaveLength(0);
  });
});

test.describe("signing up", () => {
  test("the owner confirms the email, chooses a password and signs in", async ({
    page,
    browser,
  }) => {
    await page.goto("/sign-in");
    await page.getByRole("link", { name: "Sign up" }).click();
    await expect(page.getByRole("heading", { name: "Sign up" })).toBeVisible();
    await page.getByLabel("Email").fill(ownerEmail.toUpperCase());
    await page.getByRole("button", { name: "Email me a link" }).click();
    await expect(page.getByText(linkOnItsWay)).toBeVisible();
    const link = await linkFromEmail();

    // Nobody can sign in before the link is opened.
    await signIn(page);
    await expect(formAlert(page)).toContainText("do not match");

    // An email app often opens links in its own browser.
    const emailApp = await browser.newContext();
    const opened = await emailApp.newPage();
    await opened.goto(link);
    await expect(opened.getByLabel("New password")).toBeVisible();
    expect(opened.url()).not.toContain("access_token");
    await choosePassword(opened, password);
    await expect(opened.getByText(/Your password is saved/)).toBeVisible();
    expect(await sessionCookies(emailApp)).toHaveLength(0);
    await emailApp.close();

    await signIn(page);
    await expectSignedIn(page);
  });

  test("any other email creates no account and shows the same message", async ({
    page,
  }) => {
    await page.goto("/sign-up");
    await page.getByLabel("Email").fill("stranger@example.com");
    await page.getByRole("button", { name: "Email me a link" }).click();

    await expect(page.getByText(linkOnItsWay)).toBeVisible();
    await page.waitForTimeout(500);
    expect(await accounts()).toHaveLength(0);
    expect(await emails()).toHaveLength(0);
  });

  test("the page is gone once the account is confirmed", async ({ page }) => {
    await createAccount();

    await page.goto("/sign-up");

    await expectSignInPage(page);
    await expect(page.getByRole("link", { name: "Sign up" })).toHaveCount(0);
  });

  test("a new link can be asked for before the account is confirmed", async ({
    page,
  }) => {
    for (let attempt = 0; attempt < 2; attempt++) {
      await page.goto("/sign-up");
      await page.getByLabel("Email").fill(ownerEmail);
      await page.getByRole("button", { name: "Email me a link" }).click();
      const link = await linkFromEmail();
      if (attempt === 0) continue;
      await page.goto(link);
      await expect(page.getByLabel("New password")).toBeVisible();
    }
  });

  test("a link that lost its pass on the way leads to a new link that works", async ({
    page,
  }) => {
    await page.goto("/sign-up");
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByRole("button", { name: "Email me a link" }).click();

    // What is left after another website, such as a sign-in wall, comes in between.
    const opened = await page.request.get(await linkFromEmail(), {
      maxRedirects: 0,
    });
    await page.goto(opened.headers()["location"]!.split("#")[0]!);
    await page.getByRole("link", { name: "Get a new link" }).click();
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByRole("button", { name: "Email me a link" }).click();
    await page.goto(await linkFromEmail());
    await choosePassword(page, password);
    await expect(page.getByText(/Your password is saved/)).toBeVisible();

    await signIn(page);
    await expectSignedIn(page);
  });
});

test.describe("signing in", () => {
  test.beforeEach(() => createAccount());

  test("opens the app, and it stays open after a reload", async ({ page }) => {
    await signIn(page);
    await expectSignedIn(page);

    await page.reload();
    await expectSignedIn(page);
  });

  test("returns to the page that was asked for", async ({ page }) => {
    await page.goto("/songs?sort=new");
    await expectSignInPage(page);
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL("/songs?sort=new");
  });

  test("ignores a return address on another website", async ({ page }) => {
    await page.goto("/sign-in?next=https://example.com/");
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expectSignedIn(page);
  });

  test("says the same for a wrong password and an unknown email", async ({
    page,
  }) => {
    await signIn(page, { using: "not the password" });
    const wrongPassword = await formAlert(page).textContent();
    await expect(page.getByLabel("Email")).toHaveValue(ownerEmail);

    await signIn(page, { email: "stranger@example.com" });
    await expect(formAlert(page)).toHaveText(wrongPassword!);
  });

  test("refuses a second account", async ({ page, context }) => {
    await createAccount("second@example.com");

    await signIn(page, { email: "second@example.com" });

    await expect(formAlert(page)).toContainText("do not match");
    expect(await sessionCookies(context)).toHaveLength(0);
    await page.goto("/");
    await expectSignInPage(page);
  });

  test("renews its pass when it runs out", async ({ page, context }) => {
    await signIn(page);
    await expectSignedIn(page);
    await expirePass(context);

    await page.goto("/");
    await expectSignedIn(page);
    await page.reload();
    await expectSignedIn(page);
  });

  test("signing out ends the session on that device only", async ({
    page,
    context,
    browser,
  }) => {
    const other = await (await browser.newContext()).newPage();
    await signIn(page);
    await expectSignedIn(page);
    await signIn(other);
    await expectSignedIn(other);

    await page.goto("/settings");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expectSignInPage(page);
    expect(await sessionCookies(context)).toHaveLength(0);
    await page.goto("/");
    await expectSignInPage(page);

    await other.reload();
    await expectSignedIn(other);
    await other.context().close();
  });
});

test.describe("resetting the password", () => {
  test.beforeEach(() => createAccount());

  test("works in another browser, once, and signs out every device", async ({
    page,
    browser,
  }) => {
    await signIn(page);
    await expectSignedIn(page);

    const asking = await (await browser.newContext()).newPage();
    await asking.goto("/sign-in");
    await asking.getByRole("link", { name: "Forgot your password?" }).click();
    await expect(
      asking.getByRole("heading", { name: "Reset your password" }),
    ).toBeVisible();
    await asking.getByLabel("Email").fill(ownerEmail);
    await asking.getByRole("button", { name: "Email me a link" }).click();
    await expect(asking.getByText(linkOnItsWay)).toBeVisible();
    const link = await linkFromEmail();

    const emailApp = await (await browser.newContext()).newPage();
    await emailApp.goto(link);
    await choosePassword(emailApp, "a brand new password");
    await expect(emailApp.getByText(/Your password is saved/)).toBeVisible();

    await page.reload();
    await expectSignInPage(page);
    await signIn(page);
    await expect(formAlert(page)).toContainText("do not match");
    await signIn(page, { using: "a brand new password" });
    await expectSignedIn(page);

    await emailApp.goto(link);
    await expect(emailApp.getByText(/old or was already used/)).toBeVisible();
    await expect(
      emailApp.getByRole("link", { name: "Get a new link" }),
    ).toBeVisible();
    await asking.context().close();
    await emailApp.context().close();
  });

  test("shows the same message for any email, but emails only the owner", async ({
    page,
  }) => {
    // Even another account in this Supabase gets nothing.
    await createAccount("second@example.com");
    for (const email of ["stranger@example.com", "second@example.com"]) {
      await page.goto("/forgot-password");
      await page.getByLabel("Email").fill(email);
      await page.getByRole("button", { name: "Email me a link" }).click();
      await expect(page.getByText(linkOnItsWay)).toBeVisible();
    }

    await page.waitForTimeout(500);
    expect(await emails()).toHaveLength(0);
  });

  test("explains what is wrong with a short password", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByRole("button", { name: "Email me a link" }).click();
    await page.goto(await linkFromEmail());

    await choosePassword(page, "too short");
    await expect(formAlert(page)).toContainText("at least 12 characters");

    // The link's pass still works for a second try.
    await choosePassword(page, "a brand new password");
    await expect(page.getByText(/Your password is saved/)).toBeVisible();
  });

  test("the choose-password page does nothing without a link", async ({
    page,
  }) => {
    await page.goto("/choose-password");

    await expect(page.getByText(/Open this page from the link/)).toBeVisible();
    await expect(page.getByLabel("New password")).toHaveCount(0);
  });
});

test("page scripts cannot read the cookie", async ({ page, context }) => {
  await createAccount();
  await signIn(page);
  await expectSignedIn(page);

  const cookies = await sessionCookies(context);
  expect(cookies.length).toBeGreaterThan(0);
  for (const cookie of cookies) {
    expect(cookie).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    });
  }
  expect(await page.evaluate(() => document.cookie)).toBe("");
});

test("no setting reaches the browser", async ({ page }) => {
  await createAccount();
  const bodies: Promise<string>[] = [];
  page.on("response", (response) => {
    if (response.request().redirectedTo()) return;
    bodies.push(response.text().catch(() => ""));
  });

  for (const path of ["/sign-in", "/sign-up", "/forgot-password"]) {
    await page.goto(path, { waitUntil: "networkidle" });
  }
  await signIn(page);
  await expectSignedIn(page);
  await page.waitForLoadState("networkidle");

  const everything = (await Promise.all(bodies)).join("\n");
  expect(everything).toContain("Utakan");
  for (const value of [supabaseUrl, publishableKey, secretKey]) {
    expect(everything).not.toContain(value);
  }
  await page.reload();
  expect(await page.content()).not.toContain(ownerEmail);
});

test.describe("when Supabase cannot be reached", () => {
  for (const passRanOut of [false, true]) {
    test(`the owner stays signed in${passRanOut ? ", even if the pass ran out" : ""}`, async ({
      page,
      context,
    }) => {
      await createAccount();
      await signIn(page);
      await expectSignedIn(page);
      if (passRanOut) await expirePass(context);

      // Cookies ignore the port, so this server sees the same session.
      await page.goto(unreachableUrl);
      await expect(
        page.getByRole("heading", { name: "The database cannot be reached" }),
      ).toBeVisible();

      await page.goto("/");
      await expectSignedIn(page);
    });
  }

  for (const path of ["/sign-in", "/sign-up"]) {
    test(`${path} says so`, async ({ page }) => {
      await page.goto(`${unreachableUrl}${path}`);

      await expect(
        page.getByRole("heading", { name: "The database cannot be reached" }),
      ).toBeVisible();
    });
  }

  test("asking for a reset says so, instead of promising an email", async ({
    page,
  }) => {
    await page.goto(`${unreachableUrl}/forgot-password`);
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByRole("button", { name: "Email me a link" }).click();

    await expect(formAlert(page)).toContainText("cannot be reached");
  });
});

test("a missing setting is named and keeps the app locked", async ({
  page,
}) => {
  for (const path of ["/", "/sign-in", "/sign-up"]) {
    await page.goto(`${incompleteUrl}${path}`);
    await expect(page.getByText("SUPABASE_SECRET_KEY")).toBeVisible();
    expect(await page.content()).not.toContain(publishableKey);
  }
});
