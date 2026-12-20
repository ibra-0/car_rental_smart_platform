import { test, expect, type Page } from "@playwright/test";

const seededImage =
  "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1200";

function installApiHarness(page: Page) {
  let currentRole: "user" | "admin" | null = null;
  const cars = [
    {
      id: 1,
      brand: "Toyota",
      model: "Camry",
      year: 2024,
      car_class: "comfort",
      transmission: "automatic",
      seats: 5,
      description: "Reliable comfort sedan for Almaty streets.",
      image_url: seededImage,
      hourly_price: 2500,
      daily_price: 25000,
      is_active: true,
    },
    {
      id: 2,
      brand: "Hyundai",
      model: "Accent",
      year: 2023,
      car_class: "economy",
      transmission: "automatic",
      seats: 5,
      description: "Fuel-efficient city compact.",
      image_url: seededImage,
      hourly_price: 1500,
      daily_price: 15000,
      is_active: true,
    },
  ];
  const locations = [
    {
      id: 1,
      name: "Almaty Airport",
      address: "Mailin St 2",
      district: "Turksib",
      working_hours: "24/7",
      phone: "+7 727 270 3333",
      is_active: true,
    },
  ];
  const reviews = [
    {
      id: 1,
      user_id: 2,
      user_name: "Amina",
      car_id: 1,
      booking_id: null,
      rating: 5,
      comment: "Clean Camry and fast pickup at Almaty Airport.",
      created_at: "2030-01-01T10:00:00+05:00",
      car_title: "Toyota Camry",
    },
  ];
  const bookings: Record<string, unknown>[] = [];
  const notifications: Record<string, unknown>[] = [];
  const users = [
    {
      id: 1,
      name: "Admin User",
      email: "admin@example.com",
      phone: "+7 701 000 0001",
      role: "admin",
      created_at: "2030-01-01T10:00:00+05:00",
    },
    {
      id: 2,
      name: "Alex Customer",
      email: "alex@example.com",
      phone: "+7 701 000 0002",
      role: "user",
      created_at: "2030-01-01T10:00:00+05:00",
    },
  ];

  return page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^.*\/api\/v1/, "");
    const method = req.method();
    const json = (data: unknown, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(data),
      });

    if (path === "/auth/login" && method === "POST") {
      const body = req.postDataJSON() as { email: string };
      currentRole = body.email.startsWith("admin") ? "admin" : "user";
      return json({
        access_token: `token-${currentRole}`,
        token_type: "bearer",
        expires_in: 3600,
      });
    }
    if (path === "/auth/session") {
      if (method === "DELETE") {
        currentRole = null;
        return route.fulfill({ status: 204 });
      }
      return json(currentRole ? { access_token: `token-${currentRole}` } : null);
    }
    if (path === "/auth/me" && method === "GET") {
      const u = users.find((x) =>
        x.role === currentRole && req.headers().authorization === `Bearer token-${x.role}`,
      );
      return u ? json(u) : json({ detail: "Unauthorized" }, 401);
    }
    if (path === "/auth/me" && method === "PATCH") {
      const body = req.postDataJSON() as { name: string; phone: string | null };
      const u = users.find((x) => x.role === currentRole)!;
      u.name = body.name;
      u.phone = body.phone || "";
      return json(u);
    }
    if (path === "/cars" && method === "GET") {
      const q = (url.searchParams.get("q") || "").toLowerCase();
      const cls = url.searchParams.get("car_class");
      const items = cars.filter(
        (c) =>
          c.is_active &&
          (!q || `${c.brand} ${c.model}`.toLowerCase().includes(q)) &&
          (!cls || c.car_class === cls),
      );
      return json({ items, total: items.length, limit: 100, offset: 0 });
    }
    if (path.match(/^\/cars\/\d+$/) && method === "GET") {
      const id = Number(path.split("/")[2]);
      const car = cars.find((c) => c.id === id);
      return car ? json(car) : json({ detail: "Car not found" }, 404);
    }
    if (path.match(/^\/cars\/\d+\/reviews$/) && method === "GET") {
      const id = Number(path.split("/")[2]);
      const items = reviews.filter((r) => r.car_id === id);
      return json({
        items,
        average_rating: items.length ? 5 : null,
        total: items.length,
      });
    }
    if (path.match(/^\/cars\/\d+\/reviews$/) && method === "POST") {
      const id = Number(path.split("/")[2]);
      const body = req.postDataJSON() as { rating: number; comment: string };
      const created = {
        id: reviews.length + 1,
        user_id: 2,
        user_name: "Alex Customer",
        car_id: id,
        booking_id: null,
        rating: body.rating,
        comment: body.comment,
        created_at: "2030-01-02T10:00:00+05:00",
        car_title: "Toyota Camry",
      };
      reviews.unshift(created);
      return json(created, 201);
    }
    if (path === "/locations" && method === "GET") {
      return json(locations);
    }
    if (path === "/notifications" && method === "GET") {
      return json({
        items: notifications,
        unread_count: notifications.filter((n) => !n.is_read).length,
      });
    }
    if (path === "/bookings/quote" && method === "POST") {
      const body = req.postDataJSON() as {
        car_id: number;
        starts_at: string;
        ends_at: string;
      };
      return json({
        car_id: body.car_id,
        starts_at: body.starts_at,
        ends_at: body.ends_at,
        billed_hours: 72,
        hourly_price: 2500,
        daily_price: 25000,
        subtotal: 75000,
        discount_percent: 0,
        total_price: 75000,
        currency: "KZT",
      });
    }
    if (path === "/bookings" && method === "POST") {
      const body = req.postDataJSON() as {
        car_id: number;
        starts_at: string;
        ends_at: string;
        location_id?: number;
      };
      const car = cars.find((c) => c.id === body.car_id)!;
      const created = {
        id: bookings.length + 1,
        user_id: 2,
        car_id: car.id,
        location_id: body.location_id ?? 1,
        starts_at: body.starts_at,
        ends_at: body.ends_at,
        status: "pending",
        billed_hours: 72,
        hourly_price: car.hourly_price,
        daily_price: car.daily_price,
        subtotal: 75000,
        discount_percent: 0,
        total_price: 75000,
        currency: "KZT",
        created_at: "2030-01-01T10:00:00+05:00",
        car,
        location: locations[0],
        user: { id: 2, name: "Alex Customer", email: "alex@example.com" },
      };
      bookings.push(created);
      notifications.unshift({
        id: notifications.length + 1,
        user_id: 2,
        booking_id: created.id,
        title: "Booking created",
        message: "Your Toyota Camry reservation is pending confirmation.",
        is_read: false,
        created_at: "2030-01-01T10:00:00+05:00",
      });
      return json(created, 201);
    }
    if (path === "/bookings" && method === "GET") {
      return json({
        items: bookings,
        total: bookings.length,
        limit: 50,
        offset: 0,
      });
    }
    if (path === "/recommendations" && method === "POST") {
      return json([
        {
          car: cars[0],
          quote: {
            car_id: 1,
            starts_at: "2030-01-01T10:00:00+05:00",
            ends_at: "2030-01-04T10:00:00+05:00",
            billed_hours: 72,
            hourly_price: 2500,
            daily_price: 25000,
            subtotal: 75000,
            discount_percent: 0,
            total_price: 75000,
            currency: "KZT",
          },
          reasons: ["Within daily budget"],
        },
      ]);
    }
    if (path === "/search" && method === "GET") {
      const q = (url.searchParams.get("q") || "").toLowerCase();
      return json({
        query: q,
        cars: cars.filter((c) =>
          `${c.brand} ${c.model} ${c.description}`.toLowerCase().includes(q),
        ),
        locations: locations.filter((l) =>
          `${l.name} ${l.address} ${l.district}`.toLowerCase().includes(q),
        ),
        reviews: reviews.filter((r) =>
          `${r.comment} ${r.car_title}`.toLowerCase().includes(q),
        ),
        bookings: currentRole ? bookings : [],
      });
    }
    if (path === "/admin/cars" && method === "GET") {
      return json({ items: cars, total: cars.length, limit: 100, offset: 0 });
    }
    if (path === "/admin/cars/1" && method === "PATCH") {
      Object.assign(cars[0], req.postDataJSON());
      return json(cars[0]);
    }
    if (path === "/admin/cars" && method === "POST") {
      const body = req.postDataJSON() as (typeof cars)[number];
      const created = { ...body, id: cars.length + 1 };
      cars.push(created);
      return json(created, 201);
    }
    if (path.match(/^\/admin\/cars\/\d+$/) && method === "DELETE") {
      const id = Number(path.split("/")[3]);
      const idx = cars.findIndex((c) => c.id === id);
      if (idx >= 0) cars.splice(idx, 1);
      return route.fulfill({ status: 204 });
    }
    if (path === "/admin/bookings" && method === "GET") {
      return json({
        items: bookings,
        total: bookings.length,
        limit: 100,
        offset: 0,
      });
    }
    if (path === "/admin/stats" && method === "GET") {
      return json({
        total_cars: cars.length,
        active_cars: cars.filter((c) => c.is_active).length,
        pending_bookings: bookings.length,
        bookings_by_status: {
          pending: bookings.length,
          confirmed: 0,
          rejected: 0,
          cancelled: 0,
          completed: 0,
        },
        completed_rental_value: 0,
        currency: "KZT",
      });
    }
    if (path === "/admin/locations" && method === "GET") {
      return json(locations);
    }
    if (path === "/admin/users" && method === "GET") {
      return json({ items: users, total: users.length, limit: 100, offset: 0 });
    }
    return json({ detail: "Not found" }, 404);
  });
}

test("multilanguage switching, global search, customer booking, and RBAC admin panel", async ({
  page,
}) => {
  await installApiHarness(page);

  // 1. Language switch EN -> RU -> EN
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "A better way to drive." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "RU", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Умный способ арендовать авто." }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Умный способ арендовать авто." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "EN", exact: true }).click();

  // 2. Global multi-entity search (Cars + Locations + Reviews)
  await page.goto("/search");
  await page.getByLabel("Global search").fill("Almaty");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("Almaty Airport").first()).toBeVisible();
  await expect(page.getByText("Toyota Camry").first()).toBeVisible();
  await expect(
    page.getByText("Clean Camry and fast pickup at Almaty Airport."),
  ).toBeVisible();

  // 3. Unauthenticated /admin redirects to /login
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);

  // 4. Sign in as regular customer -> book car -> verify 403 on /admin
  await page.goto("/login");
  await page.getByLabel("Email address").fill("alex@example.com");
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Good to see you, Alex." }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Explore cars" }).first().click();
  await page.getByRole("link", { name: "View details" }).first().click();
  await expect(page.locator(".price-total")).toContainText("75,000");
  await page.getByRole("link", { name: "Book this car" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(
    page.getByRole("heading", { name: "You’re on your way." }),
  ).toBeVisible();

  await page.locator(".confirmation a").click();
  await expect(page.locator(".booking-card")).toHaveCount(1);
  for (const width of [375, 390]) {
    await page.setViewportSize({ width, height: 800 });
    for (const lang of ["RU", "EN"]) {
      await page.getByRole("button", { name: lang, exact: true }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(await page.locator(".dashboard-nav button").evaluateAll((buttons) =>
        buttons.every((button) => button.scrollWidth <= button.clientWidth),
      )).toBe(true);
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 });

  // RBAC check: customer does not see Admin link in navigation
  await expect(
    page.getByRole("navigation").getByRole("link", { name: "Admin" }),
  ).toHaveCount(0);

  // 5. Sign out and sign in as admin -> manage fleet & view users
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("link", { name: "Sign in" }).first().click();
  await page.getByLabel("Email address").fill("admin@example.com");
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "At a glance." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Vehicles", exact: true }).click();
  await page.getByRole("button", { name: "Edit Toyota Camry" }).click();
  await expect(page.getByLabel("Image URL")).toHaveValue(seededImage);
  await page.getByLabel("Daily price (₸)").fill("26000");
  const save = page.waitForRequest(
    (req) => req.method() === "PATCH" && req.url().endsWith("/admin/cars/1"),
  );
  await page.getByRole("button", { name: "Save vehicle" }).click();
  expect((await save).postDataJSON()).toMatchObject({
    image_url: seededImage,
    daily_price: 26000,
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".table-vehicle img").first()).toHaveAttribute(
    "src",
    "/images/fleet/camry.jpg",
  );
  await page.getByRole("button", { name: "Users", exact: true }).click();
  await expect(page.getByText("alex@example.com")).toBeVisible();
});

for (const role of ["admin", "customer"]) {
  test(`${role} stays signed in after reload and signs out permanently`, async ({ page }) => {
    await installApiHarness(page);
    const path = role === "admin" ? "/admin" : "/dashboard";
    const heading = role === "admin" ? "At a glance." : "Good to see you, Alex.";
    await page.goto(path);
    await page.getByLabel("Email address").fill(`${role}@example.com`);
    await page.getByLabel("Password", { exact: true }).fill("password123");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(page).toHaveURL(path);
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto(path);
    await expect(page).toHaveURL(/\/login/);
  });
}

test("session errors allow retry without losing the requested route", async ({ page }) => {
  await installApiHarness(page);
  await page.route("**/api/v1/auth/session", (route) => route.fulfill({ status: 503 }));
  await page.goto("/admin");
  await expect(page.getByRole("alert")).toContainText("Could not check your session");
  await expect(page).toHaveURL("/admin");
  await page.unroute("**/api/v1/auth/session");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
});

test("a failed logout can be retried before leaving the account", async ({ page }) => {
  await installApiHarness(page);
  await page.goto("/login");
  await page.getByLabel("Email address").fill("alex@example.com");
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.route("**/api/v1/auth/session", (route) => route.fulfill({ status: 503 }));
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("alert")).toContainText("Sign-out failed");
  await page.unroute("**/api/v1/auth/session");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("finder submits a class and clears results when inputs change", async ({ page }) => {
  await installApiHarness(page);
  await page.goto("/recommendations");
  const submit = page.getByRole("button", { name: "Find my matches" });
  const request = page.waitForRequest("**/api/v1/recommendations");
  await submit.click();
  expect((await request).postDataJSON().preferred_class).toBe("comfort");
  const cards = page.locator(".recommendation-card");
  await expect(cards).toHaveCount(1);
  await page.getByLabel("Preferred class").selectOption("suv");
  await expect(cards).toHaveCount(0);
  await submit.click();
  await expect(cards).toHaveCount(1);
  await page.getByLabel("Daily budget (₸)").fill("10000");
  await expect(cards).toHaveCount(0);
});

test("busy dates do not offer a booking to guests", async ({ page }) => {
  await installApiHarness(page);
  await page.route("**/api/v1/bookings/quote", (route) =>
    route.fulfill({ status: 409 }),
  );
  await page.goto("/cars/1");
  await expect(page.getByRole("alert")).toContainText("unavailable");
  await expect(page.getByText("Available", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Sign in to book" })).toHaveCount(0);
  await page.unroute("**/api/v1/bookings/quote");
  const end = page.getByLabel("Return date & time");
  await end.fill((await end.inputValue()).slice(0, 10) + "T12:00");
  await expect(page.getByRole("link", { name: "Sign in to book" })).toBeVisible();
  await expect(page.getByText("Available", { exact: true })).toBeVisible();
});

test("quote loading replaces stale prices and blocks booking", async ({ page }) => {
  await installApiHarness(page);
  await page.route("**/api/v1/bookings/quote", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fallback();
  });

  await page.goto("/login");
  await page.getByLabel("Email address").fill("alex@example.com");
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Good to see you, Alex." }),
  ).toBeVisible();

  const quoteLoading = page.getByText("Calculating live quote…");
  const bookLink = page.getByRole("link", { name: "Book this car" });
  await page.getByRole("link", { name: "Explore cars" }).first().click();
  await page.getByRole("link", { name: "View details" }).first().click();
  await expect(quoteLoading).toBeVisible();
  await expect(bookLink).toHaveCount(0);
  await expect(page.locator(".price-total")).toContainText("75,000");
  await expect(bookLink).toBeVisible();

  const pickupInput = page.getByLabel("Pickup date & time");
  const [pickupDate, pickupTime] = (await pickupInput.inputValue()).split("T");
  const nextHour = String(Number(pickupTime.slice(0, 2)) + 1).padStart(2, "0");
  await pickupInput.fill(`${pickupDate}T${nextHour}:${pickupTime.slice(3)}`);
  await expect(quoteLoading).toBeVisible();
  await expect(page.locator(".price-total")).toHaveCount(0);
  await expect(bookLink).toHaveCount(0);
  await expect(page.locator(".price-total")).toContainText("75,000");
  await expect(bookLink).toBeVisible();

  await bookLink.click();
  const confirmButton = page.getByRole("button", { name: "Confirm booking" });
  await expect(quoteLoading).toBeVisible();
  await expect(confirmButton).toBeDisabled();
  await expect(page.locator(".price-total")).toContainText("75,000");
  await expect(confirmButton).toBeEnabled();
});

test("home reports catalog API errors instead of hiding them", async ({ page }) => {
  await installApiHarness(page);
  await page.route(/\/api\/v1\/cars\?/, async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ detail: "Catalog unavailable" }),
    });
  });

  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("Could not load the catalog");
  await expect(page.locator(".car-grid")).toHaveCount(0);
});

test("failed filters hide stale cars and recover on a new search", async ({ page }) => {
  await installApiHarness(page);
  await page.goto("/cars");
  await expect(page.locator(".car-card")).toHaveCount(2);
  await page.route(/\/api\/v1\/cars\?.*q=missing/, (route) =>
    route.fulfill({ status: 503 }),
  );
  const search = page.getByLabel("Search vehicles");
  await search.fill("missing");
  await expect(page.getByRole("alert")).toContainText("Could not load the catalog");
  await expect(page.locator(".car-card")).toHaveCount(0);
  await expect(page.locator(".empty-state")).toHaveCount(0);
  await search.fill("Accent");
  await expect(page.locator(".car-card")).toHaveCount(1);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("seeded car photos match the catalog and detail pages", async ({
  page,
}) => {
  await installApiHarness(page);
  await page.goto("/cars");

  const cardImages = page.locator(".car-card img");
  await expect(cardImages).toHaveCount(2);
  await page.evaluate(() => {
    document.querySelectorAll<HTMLImageElement>(".car-card img").forEach((img) => {
      img.loading = "eager";
    });
  });
  await expect
    .poll(() =>
      cardImages.evaluateAll((images) =>
        images.every((img) => img.complete && img.naturalWidth > 0),
      ),
    )
    .toBe(true);
  await expect(cardImages.nth(0)).toHaveAttribute(
    "src",
    "/images/fleet/camry.jpg",
  );
  await expect(cardImages.nth(1)).toHaveAttribute(
    "src",
    "/images/fleet/accent.jpg",
  );

  await page.getByRole("link", { name: "View details" }).first().click();
  const detailImage = page.locator(".gallery-main img");
  await expect(detailImage).toHaveAttribute("src", "/images/fleet/camry.jpg");
  await detailImage.evaluate((img: HTMLImageElement) => img.decode());
});

for (const width of [375, 390, 768, 1024, 1440, 1920]) {
  test(`responsive layouts have no horizontal overflow at ${width}px`, async ({ page }) => {
    await installApiHarness(page);
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/cars", "/cars/1", "/search", "/recommendations", "/login"]) {
      await page.goto(route);
      await expect(page.locator("main")).toBeVisible();
      if (route === "/cars") await expect(page.locator(".car-card")).toHaveCount(2);
      if (route === "/cars/1") await expect(page.locator(".price-total")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${route} at ${width}px`,
      ).toBe(true);
    }
  });
}

const extractedTrip = {
  starts_at: "2099-12-21T12:00:00+05:00",
  ends_at: "2099-12-23T12:00:00+05:00",
  preferred_class: "suv",
  daily_budget: 29500,
  location_id: 2,
};

test("trip prompt searches automatically and carries pickup through sign-in to checkout", async ({ page }) => {
  await installApiHarness(page);
  await page.route("**/api/v1/locations", (route) =>
    route.fulfill({ json: ["Airport", "Dostyk Plaza"].map((name, i) => ({
      id: i + 1, name, address: "Almaty", district: "Medeu",
      working_hours: "24/7", phone: null, is_active: true,
    })) }),
  );
  await page.route("**/api/v1/recommendations/extract", (route) =>
    route.fulfill({ json: extractedTrip }),
  );
  await page.goto("/recommendations");
  await expect(page.getByRole("option", { name: "Dostyk Plaza" })).toHaveCount(1);
  const input = page.getByLabel("Describe your trip");
  await input.fill("SUV from Dostyk Plaza on December 21 at noon for two days");
  const search = page.waitForRequest("**/api/v1/recommendations");
  await input.press("Enter");
  const { location_id, ...criteria } = extractedTrip;
  expect((await search).postDataJSON()).toEqual(criteria);
  await expect(page.getByLabel("Daily budget (₸)")).toHaveValue("29500");
  await expect(page.getByLabel("Preferred class")).toHaveValue("suv");
  await page.getByRole("link", { name: "View details" }).first().click();
  await page.getByRole("link", { name: "Sign in to book" }).click();
  await page.getByLabel("Email address").fill("alex@example.com");
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Pickup location" })).toHaveValue(String(location_id));
  await expect(page.getByLabel("Pickup date & time")).toHaveValue("2099-12-21T12:00");
  await expect(page.getByLabel("Return date & time")).toHaveValue("2099-12-23T12:00");
});

test("manual edits supersede pending extraction and remain usable on quota errors", async ({ page }) => {
  await installApiHarness(page);
  const endpoint = "**/api/v1/recommendations/extract";
  await page.goto("/recommendations");
  await page.getByRole("button", { name: "Airport pickup" }).click();
  const submit = page.getByRole("button", { name: "Find cars with AI" });
  const pending = Promise.withResolvers<import("@playwright/test").Route>();
  await page.route(endpoint, route => pending.resolve(route), { times: 1 });
  await submit.click();
  const route = await pending.promise;
  const budget = page.getByLabel("Daily budget (₸)");
  await budget.fill("21000");
  const finished = page.waitForResponse(endpoint);
  await route.fulfill({ json: extractedTrip });
  await finished;
  await page.route(endpoint, (next) => next.fulfill({ status: 429 }));
  await submit.click();
  await expect(page.getByRole("alert")).toContainText("Too many requests");
  await expect(budget).toHaveValue("21000");
  await page.getByRole("button", { name: "Find my matches" }).click();
  await expect(page.locator(".recommendation-card")).toHaveCount(1);
});
