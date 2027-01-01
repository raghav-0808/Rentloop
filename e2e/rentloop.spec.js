import { test, expect } from "@playwright/test";

const renterEmail = "renter@rentloop.test";
const ownerEmail = "owner@rentloop.test";
const adminEmail = "admin@rentloop.test";
const seedPassword = process.env.RENTLOOP_SEED_PASSWORD || "RentLoopLocal!2026";
const unexpectedPageErrors = [];

async function signIn(page, email, password = seedPassword) {
  await page.goto("/login");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

function dateOffset(days) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDate(value) {
  return new Date(`${value}T00:00:00.000Z`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

async function stubGeolocation(page, initialMode = "success") {
  await page.addInitScript((mode) => {
    window.__rentLoopGeolocationMode = mode;
    window.__rentLoopGeolocationCalls = 0;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition(success, error) {
          window.__rentLoopGeolocationCalls += 1;
          const currentMode = window.__rentLoopGeolocationMode;
          if (currentMode === "success") {
            success({ coords: { latitude: 12.9716, longitude: 77.5946 }, timestamp: Date.now() });
            return;
          }
          const codes = { denied: 1, unavailable: 2, timeout: 3 };
          error({ code: codes[currentMode] || 2 });
        },
      },
    });
  }, initialMode);
}

test.beforeEach(async ({ page }) => {
  unexpectedPageErrors.length = 0;
  page.on("pageerror", (error) => unexpectedPageErrors.push(error.message));
});

test("current location, manual selection, clearing, and page navigation", async ({ page }) => {
  await stubGeolocation(page);
  let reverseRequests = 0;
  await page.route("**/api/locations/reverse*", async (route) => {
    reverseRequests += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: {
          location: {
            city: "Bengaluru",
            state: "Karnataka",
            country: "India",
            latitude: 12.9716,
            longitude: 77.5946,
          },
        },
      }),
    });
  });

  await page.goto("/");
  expect(await page.evaluate(() => window.__rentLoopGeolocationCalls)).toBe(0);
  await page.getByRole("button", { name: "Use Current Location" }).click();
  await expect(page.getByRole("status").getByText("Selected: Bengaluru, Karnataka, India")).toBeVisible();
  await expect(page.getByLabel("City or location")).toHaveValue("Bengaluru");
  await expect(page.getByRole("link", { name: "OpenStreetMap" })).toBeVisible();
  expect(reverseRequests).toBe(1);

  await page.locator(".rl-search-panel > button[type='submit']").click();
  await expect(page).toHaveURL(/\/explore\?city=Bengaluru/);
  await expect(page.getByLabel("Filter by city")).toHaveValue("Bengaluru");
  await page.getByRole("button", { name: "Use Current Location" }).click();
  await expect(page.getByRole("status").getByText("Selected: Bengaluru, Karnataka, India")).toBeVisible();
  expect(reverseRequests).toBe(2);
  await page.getByRole("link", { name: "RentLoop home" }).click();
  await expect(page.getByLabel("City or location")).toHaveValue("Bengaluru");

  await page.getByLabel("City or location").fill("Mysuru");
  await page.locator(".rl-search-panel > button[type='submit']").click();
  await expect(page).toHaveURL(/\/explore\?city=Mysuru/);
  await page.getByRole("link", { name: "RentLoop home" }).click();
  await expect(page.getByLabel("City or location")).toHaveValue("Mysuru");
  await page.getByRole("button", { name: "Clear selected location" }).click();
  await expect(page.getByLabel("City or location")).toHaveValue("");
  expect(unexpectedPageErrors).toEqual([]);
});

test("location detection reports permission, availability, timeout, unsupported, and geocoding errors", async ({ page }) => {
  await stubGeolocation(page, "denied");
  await page.route("**/api/locations/reverse*", (route) => route.fulfill({
    status: 503,
    contentType: "application/json",
    body: JSON.stringify({ success: false, message: "Location lookup is temporarily unavailable." }),
  }));
  await page.goto("/");

  const detectButton = page.getByRole("button", { name: "Use Current Location" });
  await detectButton.click();
  await expect(page.getByRole("alert")).toContainText("permission was denied");

  await page.evaluate(() => { window.__rentLoopGeolocationMode = "unavailable"; });
  await detectButton.click();
  await expect(page.getByRole("alert")).toContainText("location is unavailable");

  await page.evaluate(() => { window.__rentLoopGeolocationMode = "timeout"; });
  await detectButton.click();
  await expect(page.getByRole("alert")).toContainText("timed out");

  await page.evaluate(() => { window.__rentLoopGeolocationMode = "success"; });
  await detectButton.click();
  await expect(page.getByRole("alert")).toContainText("Location lookup is temporarily unavailable.");

  await page.evaluate(() => {
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: undefined });
  });
  await detectButton.click();
  await expect(page.getByRole("alert")).toContainText("does not support location");
  expect(unexpectedPageErrors).toEqual([]);
});

test("registration, session restoration, profile/password changes, login and role protection", async ({ page }) => {
  const email = `e2e-${Date.now()}@rentloop.test`;
  const originalPassword = "RentLoopE2E!2027";
  const nextPassword = "RentLoopE2E!Changed2027";

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/register");
  await page.getByLabel("Full name").fill("E2E Browser Account");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(originalPassword);
  await page.locator('input[name="confirmPassword"]').fill(originalPassword);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create your account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: /Good to see you/ })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: /Good to see you/ })).toBeVisible();
  await page.goto("/profile");
  await page.getByLabel("Full name").fill("E2E Profile Updated");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status").getByText("Your profile has been updated.")).toBeVisible();
  await page.getByLabel("Current password").fill(originalPassword);
  await page.getByLabel("New password", { exact: true }).fill(nextPassword);
  await page.getByLabel("Confirm new password", { exact: true }).fill(nextPassword);
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("status").getByText("Password changed.")).toBeVisible();

  await page.locator(".profile-trigger").click();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);

  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(originalPassword);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("alert")).toContainText(/incorrect|invalid/i);
  await signIn(page, email, nextPassword);
  await page.reload();
  await expect(page.getByRole("heading", { name: /Good to see you/ })).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.locator(".profile-trigger").click();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Duplicate E2E Account");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(originalPassword);
  await page.locator('input[name="confirmPassword"]').fill(originalPassword);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create your account" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  expect(unexpectedPageErrors).toEqual([]);
});

test("renter search, wishlist, booking approval/cancellation, return, review and notifications", async ({ page, browser }) => {
  await signIn(page, renterEmail);
  await page.goto("/explore");
  await page.getByRole("button", { name: "Cameras" }).click();
  await page.getByLabel("Search products").fill("camera");
  await page.getByLabel("Filter by city").fill("Bengaluru");
  await page.getByLabel("Minimum daily price").fill("1500");
  await page.getByLabel("Maximum daily price").fill("2000");
  await page.getByRole("button", { name: "Find rentals" }).click();
  const camera = page.getByRole("link", { name: "Mirrorless Camera Kit" }).first();
  await expect(camera).toBeVisible();
  await page.getByLabel("Sort products").selectOption("price_asc");
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.locator(".rl-list-view")).toBeVisible();
  await page.getByRole("button", { name: "Grid view" }).click();
  await camera.click();
  await expect(page.getByRole("heading", { name: "Mirrorless Camera Kit" })).toBeVisible();
  const productUrl = page.url();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
  await page.goto("/wishlist");
  await expect(page.getByText("Mirrorless Camera Kit")).toBeVisible();
  await page.getByRole("button", { name: "Remove Mirrorless Camera Kit from wishlist" }).click();
  await expect(page.getByText("Your wishlist is taking a little nap.")).toBeVisible();

  const startDate = dateOffset(40);
  const endDate = dateOffset(42);
  await page.goto(productUrl);
  await page.locator(".rl-date-fields input").nth(0).fill(startDate);
  await page.locator(".rl-date-fields input").nth(1).fill(endDate);
  await expect(page.getByText("Estimated total")).toBeVisible();
  await page.getByRole("button", { name: "Request to rent" }).click();
  await expect(page.getByRole("status")).toContainText("Booking request created.");

  const ownerPage = await browser.newPage();
  try {
    await signIn(ownerPage, ownerEmail);
    await ownerPage.goto("/requests");
    const dateLabel = formatDate(startDate);
    const booking = ownerPage.locator(".rl-booking-card")
      .filter({ hasText: "Mirrorless Camera Kit" })
      .filter({ hasText: dateLabel });
    await expect(booking).toBeVisible();
    await booking.getByRole("button", { name: "Accept request" }).click();
    await expect(booking.getByText("Confirmed", { exact: true })).toBeVisible();

    await page.goto("/rentals");
    const renterBooking = page.locator(".rl-booking-card")
      .filter({ hasText: "Mirrorless Camera Kit" })
      .filter({ hasText: dateLabel });
    await expect(renterBooking.getByText("Confirmed", { exact: true })).toBeVisible();
    await renterBooking.getByRole("button", { name: "Cancel request" }).click();
    await expect(renterBooking.getByText("cancelled", { exact: false })).toBeVisible();

    const activeStartLabel = formatDate(dateOffset(-1));
    await page.goto("/rentals");
    const activeRental = page.locator(".rl-booking-card")
      .filter({ hasText: "Cordless Drill Set" })
      .filter({ hasText: activeStartLabel });
    await activeRental.getByRole("button", { name: "Request return" }).click();
    await expect(activeRental.getByText("return requested", { exact: false })).toBeVisible();
    await ownerPage.goto("/requests");
    const ownerActiveRental = ownerPage.locator(".rl-booking-card")
      .filter({ hasText: "Cordless Drill Set" })
      .filter({ hasText: activeStartLabel });
    await ownerActiveRental.getByRole("button", { name: "Confirm return" }).click();
    await expect(ownerActiveRental.getByText("completed", { exact: false })).toBeVisible();
    await page.goto("/rentals");
    const completedRental = page.locator(".rl-booking-card")
      .filter({ hasText: "Cordless Drill Set" })
      .filter({ hasText: activeStartLabel });
    await expect(completedRental.getByText("completed", { exact: false })).toBeVisible();

    const reviewBooking = page.locator(".rl-booking-card")
      .filter({ hasText: "Two-Person Camping Tent" })
      .filter({ hasText: formatDate(dateOffset(-12)) });
    const reviewUrl = await reviewBooking.locator(".rl-booking-item a").first().getAttribute("href");
    expect(reviewUrl).toBeTruthy();
    await reviewBooking.getByRole("button", { name: "Leave a review" }).click();
    await reviewBooking.getByLabel("Rating").selectOption("5");
    await reviewBooking.getByLabel("Your review").fill("A useful, smooth end-to-end rental.");
    await reviewBooking.getByRole("button", { name: "Submit review" }).click();
    await expect(reviewBooking.getByText("Review sent")).toBeVisible();

    await page.goto("/notifications");
    const markOneRead = page.getByRole("button", { name: "Mark read" }).first();
    if (await markOneRead.count()) await markOneRead.click();
    const markAllRead = page.getByRole("button", { name: /Mark all read/ });
    if (await markAllRead.count()) {
      await markAllRead.click();
      await expect(markAllRead).toHaveCount(0);
    }
    await expect(page.locator(".rl-notification.is-unread")).toHaveCount(0);

    await page.goto(reviewUrl);
    await expect(page.getByText("A useful, smooth end-to-end rental.").first()).toBeVisible();
  } finally {
    await ownerPage.close();
  }
  expect(unexpectedPageErrors).toEqual([]);
});

test("owner listing creation/editing publishes immediately; admin manages availability and disputes", async ({ page, browser }) => {
  const ownerPage = await browser.newPage();
  const renterPage = await browser.newPage();
  const listingTitle = `E2E listing ${Date.now()}`;
  const editedTitle = `${listingTitle} edited`;
  try {
    await stubGeolocation(ownerPage);
    await ownerPage.route("**/api/locations/reverse*", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: {
          location: {
            city: "Bengaluru",
            state: "Karnataka",
            country: "India",
            latitude: 12.9716,
            longitude: 77.5946,
          },
        },
      }),
    }));
    const loginResponsePromise = ownerPage.waitForResponse((response) =>
      response.url().includes("/api/auth/login") && response.request().method() === "POST");
    await signIn(ownerPage, ownerEmail);
    const loginResponse = await loginResponsePromise;
    const ownerId = (await loginResponse.json()).data.user._id;
    await ownerPage.route("**/api/uploads/images", (route) => route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: {
          images: [{
            url: `https://res.cloudinary.com/demo/image/upload/v123/rentloop/${ownerId}/e2e-photo.jpg`,
            publicId: `rentloop/${ownerId}/e2e-photo`,
          }],
        },
      }),
    }));
    await ownerPage.goto("/listings/new");
    await expect(ownerPage.locator('input[type="url"]')).toHaveCount(0);
    await expect(ownerPage.getByLabel(/Specifications/)).toHaveCount(0);
    await ownerPage.getByLabel("Listing title").fill(listingTitle);
    await ownerPage.getByLabel("Description").fill("A local end-to-end listing used to verify immediate publication.");
    await ownerPage.getByLabel("Category").selectOption("Electronics");
    await ownerPage.getByRole("button", { name: "Detect My Location" }).click();
    await expect(ownerPage.getByLabel("City")).toHaveValue("Bengaluru");
    await expect(ownerPage.getByLabel("State / region (optional)")).toHaveValue("Karnataka");
    await expect(ownerPage.getByLabel("Country (optional)")).toHaveValue("India");
    await expect(ownerPage.getByLabel("Latitude")).toHaveValue("12.9716");
    await expect(ownerPage.getByLabel("Longitude")).toHaveValue("77.5946");
    await ownerPage.getByLabel("Daily price").fill("250");
    await ownerPage.getByRole("button", { name: "Publish listing" }).click();
    await expect(ownerPage.getByRole("alert")).toContainText("Add at least 1 photo");
    await ownerPage.locator('input[type="file"]').setInputFiles({
      name: "listing.png",
      mimeType: "image/png",
      buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    });
    await expect(ownerPage.getByAltText("Selected listing image 1")).toBeVisible();
    await ownerPage.getByRole("button", { name: "Publish listing" }).click();
    await expect(ownerPage.getByText(listingTitle)).toBeVisible();
    const listingRow = ownerPage.locator(".owner-listing-row").filter({ hasText: listingTitle });
    await expect(listingRow.getByText("Live")).toBeVisible();
    await expect(listingRow).toContainText("Bengaluru, Karnataka, India");
    await listingRow.getByRole("link", { name: "Edit listing" }).click();
    await expect(ownerPage.getByLabel("Latitude")).toHaveValue("12.9716");
    await expect(ownerPage.getByLabel("Longitude")).toHaveValue("77.5946");
    await ownerPage.getByLabel("Listing title").fill(editedTitle);
    await ownerPage.getByRole("button", { name: "Save changes" }).click();
    await expect(ownerPage.getByText(editedTitle)).toBeVisible();

    await signIn(renterPage, renterEmail);
    await renterPage.goto(`/explore?search=${encodeURIComponent(editedTitle)}`);
    await expect(renterPage.getByRole("link", { name: editedTitle }).first()).toBeVisible();

    await signIn(page, adminEmail);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: /Admin workspace/ })).toBeVisible();
    await expect(page.locator(".rl-admin-stats .rl-admin-stat")).toHaveCount(4);

    await page.getByRole("button", { name: "People" }).click();
    const renterRow = page.locator(".rl-admin-table tbody tr").filter({ hasText: renterEmail });
    await renterRow.getByRole("button", { name: "Deactivate" }).click();
    await expect(renterRow.getByRole("button", { name: "Reactivate" })).toBeVisible();
    await renterRow.getByRole("button", { name: "Reactivate" }).click();
    await expect(renterRow.getByRole("button", { name: "Deactivate" })).toBeVisible();

    await page.getByRole("button", { name: "Listings" }).click();
    const productRow = page.locator(".rl-admin-table tbody tr").filter({ hasText: editedTitle });
    await expect(productRow).toBeVisible();
    await expect(productRow.getByText("Available")).toBeVisible();
    await productRow.getByRole("button", { name: "Pause" }).click();
    await expect(productRow.getByText("Paused")).toBeVisible();
    await productRow.getByRole("button", { name: "Restore" }).click();
    await expect(productRow.getByText("Available")).toBeVisible();

    await page.getByRole("button", { name: "Disputes" }).click();
    const disputeRow = page.locator(".rl-admin-table tbody tr").filter({ hasText: "item_not_as_described" }).first();
    await disputeRow.getByText("Review dispute").click();
    await disputeRow.getByLabel("Status").selectOption("resolved");
    await disputeRow.getByLabel("Admin response").fill("Reviewed during local end-to-end verification.");
    await disputeRow.getByLabel("Resolution").fill("The owner will inspect the returned item.");
    await disputeRow.getByRole("button", { name: "Save review" }).click();
    await expect(disputeRow.getByText("Resolved", { exact: true })).toBeVisible();

    await renterPage.goto("/notifications");
    await expect(renterPage.getByText("Dispute updated").first()).toBeVisible();

    await ownerPage.goto("/my-listings");
    const approvedRow = ownerPage.locator(".owner-listing-row").filter({ hasText: editedTitle });
    await expect(approvedRow.getByText("Live")).toBeVisible();
    await approvedRow.getByRole("button", { name: `Pause ${editedTitle}` }).click();
    await expect(approvedRow.getByRole("button", { name: `Make ${editedTitle} available` })).toBeVisible();
    await approvedRow.getByRole("button", { name: `Make ${editedTitle} available` }).click();
    await expect(approvedRow.getByRole("button", { name: `Pause ${editedTitle}` })).toBeVisible();
    ownerPage.once("dialog", (dialog) => dialog.accept());
    await approvedRow.getByRole("button", { name: `Remove ${editedTitle}` }).click();
    await expect(ownerPage.getByText(editedTitle)).toHaveCount(0);
  } finally {
    await Promise.all([ownerPage.close(), renterPage.close()]);
  }
  expect(unexpectedPageErrors).toEqual([]);
});

test("missing Cloudinary configuration is visible and never reports a false upload success", async ({ page }) => {
  await signIn(page, ownerEmail);
  await page.goto("/listings/new");
  await page.getByLabel("Listing title").fill(`E2E listing upload ${Date.now()}`);
  await page.getByLabel("Description").fill("An upload failure case that must not create a listing.");
  await page.getByLabel("Category").selectOption("Electronics");
  await page.getByLabel("City").fill("Bengaluru");
  await page.getByLabel("Daily price").fill("250");
  await page.locator('input[type="file"]').setInputFiles({
    name: "valid-header.png",
    mimeType: "image/png",
    buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  });
  await page.getByRole("button", { name: "Publish listing" }).click();
  await expect(page.getByRole("alert")).toContainText("Image uploads are not configured.");
  await page.goto("/my-listings");
  await expect(page.getByText(/E2E listing upload /)).toHaveCount(0);
  expect(unexpectedPageErrors).toEqual([]);
});

test("mobile, tablet and desktop layouts have no horizontal overflow", async ({ page }) => {
  for (const width of [375, 430, 768, 1366, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/explore");
    await expect(page.getByRole("heading", { name: /Find your next/ })).toBeVisible();
    if (width === 375) {
      const palette = await page.evaluate(() => {
        const styles = getComputedStyle(document.documentElement);
        return {
          background: styles.getPropertyValue("--paper").trim(),
          secondary: styles.getPropertyValue("--paper-deep").trim(),
          card: styles.getPropertyValue("--surface").trim(),
          accent: styles.getPropertyValue("--lime").trim(),
          text: styles.getPropertyValue("--ink").trim(),
          muted: styles.getPropertyValue("--muted").trim(),
          themeColor: document.querySelector('meta[name="theme-color"]')?.content,
        };
      });
      expect(palette).toEqual({
        background: "#090B0A",
        secondary: "#111512",
        card: "#171C18",
        accent: "#B7FF3C",
        text: "#F5F7F2",
        muted: "#929A91",
        themeColor: "#090B0A",
      });
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow, `horizontal overflow at ${width}px`).toBe(false);
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Use Current Location" })).toBeVisible();
    const homeOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(homeOverflow, `homepage horizontal overflow at ${width}px`).toBe(false);
    if (width <= 900) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await expect(page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Explore" })).toBeVisible();
      await page.getByRole("button", { name: "Close menu" }).click();
    }
  }
  expect(unexpectedPageErrors).toEqual([]);
});
