import { test, expect } from "@playwright/test";
test("complete customer journey and admin operations", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => {
    if (message.type() === "error")
      errors.push(message.text() + " " + message.location().url);
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "A better way to drive." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Find a car", exact: true }).click();
  await expect(page).toHaveURL(/\/cars\?/);
  await page
    .getByRole("combobox", { name: "Brand", exact: true })
    .selectOption("Toyota");
  await expect(page.locator(".car-card")).toHaveCount(4);
  await page
    .getByRole("combobox", { name: "Vehicle class", exact: true })
    .selectOption("Comfort");
  await expect(page.locator(".car-card")).toHaveCount(1);
  await page.getByRole("link", { name: "View details", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Toyota Camry", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".price-total")).toContainText("75,000");
  await page.getByRole("link", { name: "Book this car" }).click();
  await page.getByLabel("Full name", { exact: true }).fill("Demo Customer");
  await page
    .getByLabel("Email address", { exact: true })
    .fill("demo@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirm demo booking" }).click();
  await expect(
    page.getByRole("heading", { name: "You’re on your way." }),
  ).toBeVisible();
  await page.getByRole("link", { name: "View my bookings" }).click();
  await expect(page.locator(".booking-card")).toHaveCount(1);
  await page.goto("/cars/1");
  await expect(
    page.getByRole("button", { name: "Currently unavailable" }),
  ).toBeDisabled();
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Cancel reservation" }).click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.locator(".booking-card .status")).toHaveText("Cancelled");
  await page.goto("/recommendations");
  await page.getByRole("button", { name: "Find my matches" }).click();
  await expect(page.locator(".recommendation-card").first()).toBeVisible();
  await page.goto("/admin");
  await page.getByRole("button", { name: "Add vehicle", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Brand", { exact: true }).fill("Chevrolet");
  await dialog.getByLabel("Model", { exact: true }).fill("Onix");
  await dialog.getByLabel("Year", { exact: true }).fill("2023");
  await dialog
    .getByLabel("Reference photograph")
    .selectOption("/images/fleet/onix.jpg");
  await page.getByRole("button", { name: "Save vehicle" }).click();
  const addedVehicle = page.locator("tbody tr").last();
  await expect(addedVehicle).toContainText("Chevrolet Onix");
  await addedVehicle
    .getByRole("button", { name: "Edit Chevrolet Onix", exact: true })
    .click();
  await dialog.getByLabel("Daily price (₸)").fill("29000");
  await page.getByRole("button", { name: "Save vehicle" }).click();
  await expect(addedVehicle).toContainText("29,000");
  await addedVehicle
    .getByRole("button", { name: "Toggle Chevrolet Onix availability" })
    .click();
  await expect(addedVehicle).toContainText("Reserved");
  await addedVehicle
    .getByRole("button", { name: "Delete Chevrolet Onix", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByText("Chevrolet Onix", { exact: true })).toHaveCount(
    1,
  );
  await page.goto("/booking/1");
  await page.getByLabel("Full name", { exact: true }).fill("Demo Customer");
  await page
    .getByLabel("Email address", { exact: true })
    .fill("demo@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirm demo booking" }).click();
  await expect(
    page.getByRole("heading", { name: "You’re on your way." }),
  ).toBeVisible();
  await page.goto("/admin");
  await page.getByRole("button", { name: "Bookings", exact: true }).click();
  const upcoming = page.locator("tr").filter({
    has: page.locator("select option:checked", { hasText: "Upcoming" }),
  });
  await upcoming.getByRole("combobox").selectOption("Active");
  const active = page.locator("tr").filter({
    has: page.locator("select option:checked", { hasText: "Active" }),
  });
  await active.getByRole("combobox").selectOption("Completed");
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Previous", exact: true }).click();
  await expect(page.locator(".booking-card .completed")).toHaveText(
    "Completed",
  );
  const stored = await page.evaluate(() => JSON.stringify(localStorage));
  expect(stored).not.toContain("demo@example.com");
  expect(stored).not.toContain("Demo Customer");
  expect(errors).toEqual([]);
});
test("responsive pages have no overflow or broken images", async ({ page }) => {
  test.setTimeout(120000);
  for (const width of [375, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of [
      "/",
      "/cars",
      "/cars/1",
      "/booking/1",
      "/login",
      "/register",
      "/dashboard",
      "/recommendations",
      "/admin",
    ]) {
      await page.goto(route);
      await expect(page.locator("main")).toBeVisible();
      await page.locator("img").evaluateAll((imgs) =>
        Promise.all(
          imgs.map((i) => {
            (i as HTMLImageElement).loading = "eager";
            return (i as HTMLImageElement).decode().catch(() => {});
          }),
        ),
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${route} at ${width}px`,
      ).toBe(true);
      expect(
        await page
          .locator("img")
          .evaluateAll((imgs) =>
            imgs.every((i) => (i as HTMLImageElement).naturalWidth > 0),
          ),
        `images at ${route}`,
      ).toBe(true);
    }
  }
});
test("invalid routes, empty filters, auth and unavailable booking", async ({
  page,
}) => {
  await page.goto("/cars/not-a-car");
  await expect(
    page.getByRole("heading", { name: "This road doesn’t lead anywhere." }),
  ).toBeVisible();
  await page.goto("/cars");
  await page.getByLabel("Search vehicles").fill("does-not-exist");
  await expect(
    page.getByRole("heading", { name: "No cars found" }),
  ).toBeVisible();
  await page.goto("/cars/8");
  await expect(
    page.getByRole("button", { name: "Currently unavailable" }),
  ).toBeDisabled();
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue as demo driver" }).click();
  await expect(
    page.getByRole("heading", { name: "Good to see you, Demo." }),
  ).toBeVisible();
});

test("mobile navigation, filters and monthly pricing", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Explore cars" })
    .click();
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Vehicle class", exact: true })
    .selectOption("Premium");
  await expect(page.locator(".car-card")).toHaveCount(4);
  await page.getByRole("button", { name: "Close filters" }).click();
  await page.goto("/cars/1?start=2099-01-01T10:00&end=2099-01-31T10:00");
  await expect(page.locator(".price-total")).toContainText("600,000");
  await expect(page.locator(".price-summary")).toContainText("150,000");
  await page.getByLabel("Return date and time").fill("2098-12-31T10:00");
  await expect(
    page.getByRole("button", { name: "Currently unavailable" }),
  ).toBeDisabled();
  await expect(page.getByRole("alert")).toContainText(
    "Return must be after pickup",
  );
});

test("catalog filters survive reload and same-page navigation", async ({
  page,
}) => {
  await page.goto(
    "/cars?category=SUV&start=2099-01-01T10:00&end=2099-01-03T10:00",
  );
  await page
    .getByRole("combobox", { name: "Brand", exact: true })
    .selectOption("Toyota");
  await page
    .getByRole("combobox", { name: "Sort vehicles" })
    .selectOption("price-desc");
  await page.reload();
  await expect(
    page.getByRole("combobox", { name: "Brand", exact: true }),
  ).toHaveValue("Toyota");
  await expect(
    page.getByRole("combobox", { name: "Vehicle class", exact: true }),
  ).toHaveValue("SUV");
  await expect(
    page.getByRole("combobox", { name: "Sort vehicles" }),
  ).toHaveValue("price-desc");
  await expect(page.locator(".car-card")).toHaveCount(2);
  await page.getByRole("button", { name: "Clear dates" }).click();
  await expect(
    page.getByRole("combobox", { name: "Brand", exact: true }),
  ).toHaveValue("Toyota");
  await expect(page).not.toHaveURL(/start=/);
  await page
    .getByRole("link", { name: "Long-term rental", exact: true })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Brand", exact: true }),
  ).toHaveValue("");
  await expect(
    page.getByRole("combobox", { name: "Vehicle class", exact: true }),
  ).toHaveValue("");
  await expect(page).toHaveURL(/term=long/);
  await expect(page.locator(".car-card")).toHaveCount(24);
});

test("vehicle photos stay consistent across catalog, details and administration", async ({
  page,
}) => {
  await page.goto("/cars");
  await expect(page.locator(".car-photo img")).toHaveCount(24);
  const photos = await page.locator(".car-photo img").evaluateAll((images) =>
    images.map((image) => ({
      src: image.getAttribute("src"),
      alt: image.getAttribute("alt"),
    })),
  );
  expect(new Set(photos.map((photo) => photo.src)).size).toBe(24);
  expect(photos.every((photo) => photo.src?.startsWith("/images/fleet/"))).toBe(
    true,
  );
  for (const id of ["12", "18", "22", "23", "24"]) {
    await page.goto(`/cars/${id}`);
    await expect(page.locator(".gallery-main img")).toBeVisible();
    await expect(page.locator(".gallery-thumbs")).toHaveCount(0);
    expect(
      await page
        .locator(".gallery-main img")
        .evaluate((image) =>
          (image as HTMLImageElement)
            .decode()
            .then(() => (image as HTMLImageElement).naturalWidth),
        ),
    ).toBeGreaterThan(0);
  }
  await page.goto("/admin");
  await page
    .getByRole("button", { name: "Edit Toyota Camry", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Model", { exact: true }).fill("Corolla");
  await expect(dialog.getByLabel("Reference photograph")).toHaveValue("");
  await expect(
    dialog.getByText(
      "No licensed photograph is available for this model and year.",
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save vehicle" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Year", { exact: true }).fill("2021");
  await dialog
    .getByLabel("Reference photograph")
    .selectOption("/images/fleet/corolla.jpg");
  await page.getByRole("button", { name: "Save vehicle" }).click();
  await expect(dialog).toHaveCount(0);
  await page.goto("/cars/1");
  await expect(
    page.getByRole("heading", {
      name: "Toyota Corolla",
      level: 1,
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator(".gallery-main img")).toHaveAttribute(
    "src",
    "/images/fleet/corolla.jpg",
  );
  await page.getByRole("link", { name: "Photo credits", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Photo credits", exact: true }),
  ).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(24);
});
