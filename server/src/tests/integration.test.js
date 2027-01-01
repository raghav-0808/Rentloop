import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { assertLocalTestMongoUri } from "../utils/localTestDatabase.js";

test("database-backed Phase 3 API workflows use only the local test database", async (t) => {
  const testUri = process.env.MONGODB_TEST_URI;
  if (!testUri) {
    t.skip("Set MONGODB_TEST_URI to local rentloop_test to run database integration checks.");
    return;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Integration tests cannot run with NODE_ENV=production.");
  }
  assertLocalTestMongoUri(testUri);
  process.env.MONGODB_URI ||= testUri;
  process.env.JWT_SECRET = "phase3-integration-secret-at-least-32-characters";
  process.env.CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
  process.env.NODE_ENV = "test";
  process.env.PLATFORM_FEE_RATE = "0.1";

  const [
    { default: app },
    { default: request },
    mongooseModule,
    { connectDatabase },
    { createAuthToken },
    { calculateBookingAmounts },
    UserModule,
    ProductModule,
    BookingModule,
    ReviewModule,
    DisputeModule,
    NotificationModule,
  ] = await Promise.all([
    import("../app.js"),
    import("supertest"),
    import("mongoose"),
    import("../config/database.js"),
    import("../services/authService.js"),
    import("../services/bookingService.js"),
    import("../models/User.js"),
    import("../models/Product.js"),
    import("../models/Booking.js"),
    import("../models/Review.js"),
    import("../models/Dispute.js"),
    import("../models/Notification.js"),
  ]);

  const mongoose = mongooseModule.default;
  const User = UserModule.default;
  const Product = ProductModule.default;
  const Booking = BookingModule.default;
  const Review = ReviewModule.default;
  const Dispute = DisputeModule.default;
  const Notification = NotificationModule.default;
  const runId = new mongoose.Types.ObjectId().toString();
  const userIds = [];
  const productIds = [];
  const bookingIds = [];
  const disputeIds = [];
  const notificationIds = [];
  const reviewIds = [];
  let transactionsSupported = false;

  function dateAtOffset(offset) {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() + offset);
    return date;
  }

  function dateString(offset) {
    return dateAtOffset(offset).toISOString().slice(0, 10);
  }

  function withCookie(req, token) {
    return req.set("Cookie", `rentloop_token=${token}`);
  }

  try {
    await connectDatabase(testUri);
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    transactionsSupported = Boolean(hello.setName || hello.msg === "isdbgrid");
    await Promise.all([User.init(), Product.init(), Booking.init(), Review.init(), Dispute.init(), Notification.init()]);

    const [renter, owner, admin, outsider] = await User.create([
      { name: `Renter ${runId}`, email: `renter.${runId}@rentloop.test`, passwordHash: "test-only-hash", role: "renter" },
      { name: `Owner ${runId}`, email: `owner.${runId}@rentloop.test`, passwordHash: "test-only-hash", role: "owner" },
      { name: `Admin ${runId}`, email: `admin.${runId}@rentloop.test`, passwordHash: "test-only-hash", role: "admin" },
      { name: `Outsider ${runId}`, email: `outsider.${runId}@rentloop.test`, passwordHash: "test-only-hash", role: "renter" },
    ]);
    userIds.push(renter._id, owner._id, admin._id, outsider._id);

    const tokens = {
      renter: createAuthToken({ id: renter.id }),
      owner: createAuthToken({ id: owner.id }),
      admin: createAuthToken({ id: admin.id }),
      outsider: createAuthToken({ id: outsider.id }),
    };

    const [reviewProduct, activeProduct, pendingProduct] = await Product.create([
      {
        owner: owner._id,
        title: `Review test item ${runId}`,
        description: "An approved item used for review and integration API checks.",
        category: "Electronics",
        condition: "good",
        city: "Bengaluru",
        dailyPrice: 125,
        securityDeposit: 300,
        status: "approved",
        isAvailable: true,
      },
      {
        owner: owner._id,
        title: `Active test item ${runId}`,
        description: "An approved item used for transaction and dispute checks.",
        category: "Tools and machinery",
        condition: "good",
        city: "Bengaluru",
        dailyPrice: 80,
        securityDeposit: 100,
        status: "approved",
        isAvailable: true,
      },
      {
        owner: owner._id,
        title: `Pending test item ${runId}`,
        description: "A legacy pending item now available to renters.",
        category: "Electronics",
        condition: "new",
        city: "Bengaluru",
        dailyPrice: 200,
        securityDeposit: 0,
        status: "pending",
        isAvailable: true,
      },
    ]);
    productIds.push(reviewProduct._id, activeProduct._id, pendingProduct._id);

    const completedStart = dateAtOffset(-8);
    const completedEnd = dateAtOffset(-6);
    const pendingStart = dateAtOffset(30);
    const pendingEnd = dateAtOffset(32);
    const completedBooking = await Booking.create({
      product: reviewProduct._id,
      owner: owner._id,
      renter: renter._id,
      startDate: completedStart,
      endDate: completedEnd,
      totalDays: 2,
      ...calculateBookingAmounts(reviewProduct.dailyPrice, reviewProduct.securityDeposit, 2, 0.1),
      bookingStatus: "completed",
      paymentStatus: "paid",
      returnStatus: "returned",
    });
    const pendingBooking = await Booking.create({
      product: reviewProduct._id,
      owner: owner._id,
      renter: renter._id,
      startDate: pendingStart,
      endDate: pendingEnd,
      totalDays: 2,
      ...calculateBookingAmounts(reviewProduct.dailyPrice, reviewProduct.securityDeposit, 2, 0.1),
      bookingStatus: "pending",
      paymentStatus: "pending",
      returnStatus: "not_started",
    });
    const activeBooking = await Booking.create({
      product: activeProduct._id,
      owner: owner._id,
      renter: renter._id,
      startDate: dateAtOffset(-1),
      endDate: dateAtOffset(3),
      totalDays: 4,
      ...calculateBookingAmounts(activeProduct.dailyPrice, activeProduct.securityDeposit, 4, 0.1),
      bookingStatus: "active",
      paymentStatus: "paid",
      returnStatus: "not_started",
    });
    bookingIds.push(completedBooking._id, pendingBooking._id, activeBooking._id);

    const dispute = await Dispute.create({
      booking: activeBooking._id,
      raisedBy: renter._id,
      reason: "item_not_as_described",
      description: `Seeded admin review case ${runId}.`,
      status: "open",
    });
    disputeIds.push(dispute._id);

    await Notification.deleteMany({ recipient: { $in: [renter._id, owner._id] } });
    const [renterNoticeOne, renterNoticeTwo, ownerNotice] = await Notification.create([
      { recipient: renter._id, title: `Unread one ${runId}`, message: "First renter notification.", type: "system" },
      { recipient: renter._id, title: `Unread two ${runId}`, message: "Second renter notification.", type: "booking" },
      { recipient: owner._id, title: `Owner only ${runId}`, message: "Owner notification.", type: "system" },
    ]);
    notificationIds.push(renterNoticeOne._id, renterNoticeTwo._id, ownerNotice._id);

    await t.test("reviews require completed participant bookings and return real averages", async () => {
      const earlyReview = await withCookie(request(app).post("/api/reviews"), tokens.renter)
        .send({ booking: pendingBooking.id, rating: 5, comment: "Too early." });
      assert.equal(earlyReview.status, 400);

      const created = await withCookie(request(app).post("/api/reviews"), tokens.renter)
        .send({ booking: completedBooking.id, rating: 4, comment: "A useful, smooth rental." });
      assert.equal(created.status, 201);
      reviewIds.push(created.body.data.review._id);

      const duplicate = await withCookie(request(app).post("/api/reviews"), tokens.renter)
        .send({ booking: completedBooking.id, rating: 5, comment: "Duplicate review." });
      assert.equal(duplicate.status, 409);

      const invalidRating = await withCookie(request(app).post("/api/reviews"), tokens.renter)
        .send({ booking: completedBooking.id, rating: 6, comment: "Invalid rating." });
      assert.equal(invalidRating.status, 400);

      const list = await request(app).get(`/api/reviews/product/${reviewProduct.id}`);
      assert.equal(list.status, 200);
      assert.equal(list.body.data.summary.totalReviews, 1);
      assert.equal(list.body.data.summary.averageRating, 4);
    });

    await t.test("listing image metadata is owner-scoped and private from public product responses", async () => {
      const foreignPublicId = `rentloop/${outsider.id}/image`;
      const foreignUrl = `https://res.cloudinary.com/demo/image/upload/v123/${foreignPublicId}.jpg`;
      const foreignAsset = await withCookie(request(app).patch(`/api/products/${reviewProduct.id}`), tokens.owner)
        .send({ images: [foreignUrl], imageAssets: [{ url: foreignUrl, publicId: foreignPublicId }] });
      assert.equal(foreignAsset.status, 400);

      const unauthorizedEdit = await withCookie(request(app).patch(`/api/products/${reviewProduct.id}`), tokens.outsider)
        .send({ title: "Attempted unauthorized edit" });
      assert.equal(unauthorizedEdit.status, 404);

      const publicDetails = await request(app).get(`/api/products/${reviewProduct.id}`);
      assert.equal(publicDetails.status, 200);
      assert.equal(Object.hasOwn(publicDetails.body.data.product, "imageAssets"), false);

      const unavailable = await withCookie(request(app).patch(`/api/products/${reviewProduct.id}/availability`), tokens.owner)
        .send({ isAvailable: false });
      assert.equal(unavailable.status, 200);
      assert.equal(unavailable.body.data.product.isAvailable, false);
      assert.equal((await request(app).get(`/api/products/${reviewProduct.id}`)).status, 404);
      const unauthorizedAvailability = await withCookie(request(app).patch(`/api/products/${reviewProduct.id}/availability`), tokens.outsider)
        .send({ isAvailable: true });
      assert.equal(unauthorizedAvailability.status, 404);
      const availableAgain = await withCookie(request(app).patch(`/api/products/${reviewProduct.id}/availability`), tokens.owner)
        .send({ isAvailable: true });
      assert.equal(availableAgain.status, 200);
    });

    await t.test("listing locations are validated, private, and city search includes legacy listings", async () => {
      const locationTitle = `Located item ${runId}`;
      const createLocation = await withCookie(request(app).post("/api/products"), tokens.owner)
        .send({
          title: locationTitle,
          description: "A listing with a reviewed city and private map coordinates.",
          category: "Electronics",
          condition: "good",
          city: "Bengaluru",
          state: "Karnataka",
          country: "India",
          latitude: 12.9716,
          longitude: 77.5946,
          dailyPrice: 500,
          images: ["https://example.com/location-listing.jpg"],
        });
      assert.equal(createLocation.status, 201);
      const locationProductId = createLocation.body.data.product._id;
      productIds.push(locationProductId);
      assert.equal(createLocation.body.data.product.status, "approved");
      assert.equal(createLocation.body.data.product.isAvailable, true);
      assert.equal(Object.hasOwn(createLocation.body.data.product, "latitude"), false);
      assert.equal(Object.hasOwn(createLocation.body.data.product, "longitude"), false);

      const publicLocation = await request(app).get(`/api/products/${locationProductId}`);
      assert.equal(publicLocation.status, 200);

      const savedLocation = await Product.findById(locationProductId).select("+latitude +longitude");
      assert.equal(savedLocation.city, "Bengaluru");
      assert.equal(savedLocation.state, "Karnataka");
      assert.equal(savedLocation.country, "India");
      assert.equal(savedLocation.latitude, 12.9716);
      assert.equal(savedLocation.longitude, 77.5946);

      const ownerListing = await withCookie(request(app).get(`/api/products/my-listings/${locationProductId}`), tokens.owner);
      assert.equal(ownerListing.status, 200);
      assert.equal(ownerListing.body.data.product.latitude, 12.9716);
      assert.equal(ownerListing.body.data.product.longitude, 77.5946);

      const partialCoordinates = await withCookie(request(app).post("/api/products"), tokens.owner)
        .send({
          title: `Partial location ${runId}`,
          description: "An invalid listing with only one coordinate.",
          category: "Electronics",
          condition: "good",
          city: "Bengaluru",
          latitude: 12.97,
          dailyPrice: 500,
        });
      assert.equal(partialCoordinates.status, 400);

      const outOfRangeCoordinates = await withCookie(request(app).post("/api/products"), tokens.owner)
        .send({
          title: `Out of range location ${runId}`,
          description: "An invalid listing with a coordinate outside the globe.",
          category: "Electronics",
          condition: "good",
          city: "Bengaluru",
          latitude: 91,
          longitude: 77,
          dailyPrice: 500,
        });
      assert.equal(outOfRangeCoordinates.status, 400);

      const cityResults = await request(app).get("/api/products?city=bengaluru");
      assert.equal(cityResults.status, 200);
      assert.ok(cityResults.body.data.items.some((item) => item._id === locationProductId));
      assert.ok(cityResults.body.data.items.some((item) => item._id === reviewProduct.id));
      assert.ok(cityResults.body.data.items.some((item) => item._id === pendingProduct.id));
      assert.ok(cityResults.body.data.items.every((item) => !Object.hasOwn(item, "latitude") && !Object.hasOwn(item, "longitude")));

      const popularResults = await request(app).get("/api/products?city=Bengaluru&sort=popular");
      assert.equal(popularResults.status, 200);
      assert.ok(popularResults.body.data.items.every((item) => !Object.hasOwn(item, "latitude") && !Object.hasOwn(item, "longitude")));
    });

    await t.test("admin routes are role protected and manage listing availability and disputes", async () => {
      const denied = await withCookie(request(app).get("/api/admin/dashboard"), tokens.renter);
      assert.equal(denied.status, 403);

      const dashboard = await withCookie(request(app).get("/api/admin/dashboard"), tokens.admin);
      assert.equal(dashboard.status, 200);
      assert.ok(dashboard.body.data.users >= 4);
      assert.ok(dashboard.body.data.products >= 3);
      assert.ok(dashboard.body.data.bookings >= 3);

      const users = await withCookie(request(app).get("/api/admin/users"), tokens.admin);
      assert.equal(users.status, 200);
      assert.ok(users.body.data.items.some((item) => item._id === renter.id));
      assert.ok(users.body.data.items.every((item) => !Object.hasOwn(item, "passwordHash")));

      const bookings = await withCookie(request(app).get("/api/admin/bookings"), tokens.admin);
      assert.equal(bookings.status, 200);
      assert.ok(bookings.body.data.items.some((item) => item._id === pendingBooking.id));

      const products = await withCookie(request(app).get("/api/admin/products"), tokens.admin);
      assert.equal(products.status, 200);
      const paused = await withCookie(request(app).patch(`/api/admin/products/${pendingProduct.id}/status`), tokens.admin)
        .send({ status: "suspended" });
      assert.equal(paused.status, 200);
      assert.equal(paused.body.data.product.isAvailable, false);
      const restored = await withCookie(request(app).patch(`/api/admin/products/${pendingProduct.id}/status`), tokens.admin)
        .send({ status: "approved" });
      assert.equal(restored.status, 200);
      assert.equal(restored.body.data.product.isAvailable, true);
      const removedReviewStatus = await withCookie(request(app).patch(`/api/admin/products/${pendingProduct.id}/status`), tokens.admin)
        .send({ status: "pending" });
      assert.equal(removedReviewStatus.status, 400);

      const deactivate = await withCookie(request(app).patch(`/api/admin/users/${renter.id}/status`), tokens.admin)
        .send({ isActive: false });
      assert.equal(deactivate.status, 200);
      const inactiveSession = await withCookie(request(app).get("/api/auth/me"), tokens.renter);
      assert.equal(inactiveSession.status, 401);
      const reactivate = await withCookie(request(app).patch(`/api/admin/users/${renter.id}/status`), tokens.admin)
        .send({ isActive: true });
      assert.equal(reactivate.status, 200);

      const disputes = await withCookie(request(app).get("/api/admin/disputes"), tokens.admin);
      assert.equal(disputes.status, 200);
      assert.ok(disputes.body.data.items.some((item) => item._id === dispute.id && item.booking?.product?.title));

      const resolveWithoutText = await withCookie(request(app).patch(`/api/admin/disputes/${dispute.id}`), tokens.admin)
        .send({ status: "resolved" });
      assert.equal(resolveWithoutText.status, 400);
      const underReview = await withCookie(request(app).patch(`/api/admin/disputes/${dispute.id}`), tokens.admin)
        .send({ status: "under_review", adminResponse: "The case is being reviewed." });
      assert.equal(underReview.status, 200);
      const resolved = await withCookie(request(app).patch(`/api/admin/disputes/${dispute.id}`), tokens.admin)
        .send({ status: "resolved", adminResponse: "The case is complete.", resolution: "The owner will inspect the item." });
      assert.equal(resolved.status, 200);
      assert.equal(resolved.body.data.dispute.resolution, "The owner will inspect the item.");
      const renterUpdate = await Notification.findOne({ recipient: renter._id, relatedId: dispute._id, type: "dispute" });
      const ownerUpdate = await Notification.findOne({ recipient: owner._id, relatedId: dispute._id, type: "dispute" });
      const outsiderUpdate = await Notification.findOne({ recipient: outsider._id, relatedId: dispute._id, type: "dispute" });
      assert.ok(renterUpdate);
      assert.ok(ownerUpdate);
      assert.equal(outsiderUpdate, null);

      const nonAdminUpdate = await withCookie(request(app).patch(`/api/admin/disputes/${dispute.id}`), tokens.renter)
        .send({ status: "rejected" });
      assert.equal(nonAdminUpdate.status, 403);
    });

    await t.test("notification list, unread count, and read actions are recipient-scoped", async () => {
      await Notification.deleteMany({
        recipient: { $in: [renter._id, owner._id] },
        relatedId: dispute._id,
        type: "dispute",
      });
      const renterList = await withCookie(request(app).get("/api/notifications"), tokens.renter);
      assert.equal(renterList.status, 200);
      assert.equal(renterList.body.data.unreadCount, 2);
      assert.ok(renterList.body.data.items.every((item) => String(item.recipient) === renter.id));
      assert.ok(!renterList.body.data.items.some((item) => item.title === `Owner only ${runId}`));

      const singleRead = await withCookie(request(app).patch(`/api/notifications/${renterNoticeOne.id}/read`), tokens.renter);
      assert.equal(singleRead.status, 200);
      const countAfterSingle = await withCookie(request(app).get("/api/notifications/unread-count"), tokens.renter);
      assert.equal(countAfterSingle.body.data.unreadCount, 1);

      const allRead = await withCookie(request(app).patch("/api/notifications/read-all"), tokens.renter);
      assert.equal(allRead.status, 200);
      assert.equal(allRead.body.data.updatedCount, 1);
      const countAfterAll = await withCookie(request(app).get("/api/notifications/unread-count"), tokens.renter);
      assert.equal(countAfterAll.body.data.unreadCount, 0);
      const ownerCount = await withCookie(request(app).get("/api/notifications/unread-count"), tokens.owner);
      assert.equal(ownerCount.body.data.unreadCount, 1);
    });

    await t.test("booking lists, participant access, and date validation are enforced", async () => {
      const rentals = await withCookie(request(app).get("/api/bookings/my-rentals"), tokens.renter);
      assert.equal(rentals.status, 200);
      assert.ok(rentals.body.data.items.some((item) => item._id === completedBooking.id));
      const requests = await withCookie(request(app).get("/api/bookings/my-requests"), tokens.owner);
      assert.equal(requests.status, 200);
      assert.ok(requests.body.data.items.some((item) => item._id === pendingBooking.id));

      const details = await withCookie(request(app).get(`/api/bookings/${activeBooking.id}`), tokens.renter);
      assert.equal(details.status, 200);
      const forbiddenDetails = await withCookie(request(app).get(`/api/bookings/${activeBooking.id}`), tokens.outsider);
      assert.equal(forbiddenDetails.status, 403);

      const pastDate = await withCookie(request(app).post("/api/bookings"), tokens.renter)
        .send({ product: reviewProduct.id, startDate: "2000-01-01", endDate: "2000-01-03" });
      assert.equal(pastDate.status, 400);
      const reversedRange = await withCookie(request(app).post("/api/bookings"), tokens.renter)
        .send({ product: reviewProduct.id, startDate: dateString(5), endDate: dateString(5) });
      assert.equal(reversedRange.status, 400);
      const directCompletion = await withCookie(request(app).patch(`/api/bookings/${activeBooking.id}/status`), tokens.owner)
        .send({ bookingStatus: "completed" });
      assert.equal(directCompletion.status, 400);
    });

    await t.test("uploads reject invalid files and report missing Cloudinary configuration", async () => {
      const wrongMime = await withCookie(request(app).post("/api/uploads/images"), tokens.owner)
        .attach("images", Buffer.from("not an image"), { filename: "bad.txt", contentType: "text/plain" });
      assert.equal(wrongMime.status, 400);

      const badSignature = await withCookie(request(app).post("/api/uploads/images"), tokens.owner)
        .attach("images", Buffer.from("not a png"), { filename: "bad.png", contentType: "image/png" });
      assert.equal(badSignature.status, 400);

      const tooLarge = await withCookie(request(app).post("/api/uploads/images"), tokens.owner)
        .attach("images", Buffer.alloc(5 * 1024 * 1024 + 1), { filename: "large.png", contentType: "image/png" });
      assert.equal(tooLarge.status, 413);

      const cloudinaryConfigured = [
        process.env.CLOUDINARY_CLOUD_NAME,
        process.env.CLOUDINARY_API_KEY,
        process.env.CLOUDINARY_API_SECRET,
      ].every(Boolean);
      if (cloudinaryConfigured) {
        t.diagnostic("Cloudinary upload call skipped because credentials are configured; avoid external upload in tests.");
        return;
      }
      const noFiles = await withCookie(request(app).post("/api/uploads/images"), tokens.owner);
      assert.equal(noFiles.status, 400);

      const validPngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
      const missingProvider = await withCookie(request(app).post("/api/uploads/images"), tokens.owner)
        .attach("images", validPngHeader, { filename: "header.png", contentType: "image/png" });
      assert.equal(missingProvider.status, 503);

      const tooManyFilesRequest = withCookie(request(app).post("/api/uploads/images"), tokens.owner);
      for (let index = 0; index < 5; index += 1) {
        tooManyFilesRequest.attach("images", validPngHeader, { filename: `image-${index}.png`, contentType: "image/png" });
      }
      assert.equal((await tooManyFilesRequest).status, 400);
    });

    await t.test("transaction workflows: booking lifecycle, overlap, ownership, and dispute creation", { skip: !transactionsSupported && "Local MongoDB is standalone; transactions require a replica set." }, async () => {
      const lifecycleProduct = await Product.create({
        owner: owner._id,
        title: `Lifecycle item ${runId}`,
        description: "An approved item used only for lifecycle API verification.",
        category: "Tools and machinery",
        condition: "good",
        city: "Bengaluru",
        dailyPrice: 125,
        securityDeposit: 300,
        status: "approved",
        isAvailable: true,
      });
      productIds.push(lifecycleProduct._id);

      const bookingCountBeforeSelfAttempt = await Booking.countDocuments({ product: lifecycleProduct._id });
      const revisionBeforeSelfAttempt = (await Product.findById(lifecycleProduct._id).select("+bookingRevision")).bookingRevision;
      const selfBooking = await withCookie(request(app).post("/api/bookings"), tokens.owner)
        .send({ product: lifecycleProduct.id, startDate: dateString(4), endDate: dateString(7) });
      assert.equal(selfBooking.status, 400);
      assert.equal(await Booking.countDocuments({ product: lifecycleProduct._id }), bookingCountBeforeSelfAttempt);
      const revisionAfterSelfAttempt = (await Product.findById(lifecycleProduct._id).select("+bookingRevision")).bookingRevision;
      assert.equal(revisionAfterSelfAttempt, revisionBeforeSelfAttempt, "failed self-booking transaction must roll back its product write");

      const firstRequest = await withCookie(request(app).post("/api/bookings"), tokens.renter)
        .send({ product: lifecycleProduct.id, startDate: dateString(4), endDate: dateString(7), dailyPrice: 1, totalAmount: 1 });
      assert.equal(firstRequest.status, 201);
      const firstBooking = firstRequest.body.data.booking;
      bookingIds.push(firstBooking._id);
      assert.equal(firstBooking.rentalAmount, 375);
      assert.equal(firstBooking.securityDeposit, 300);
      assert.equal(firstBooking.platformFee, 37.5);
      assert.equal(firstBooking.totalAmount, 712.5);

      const competingRequest = await withCookie(request(app).post("/api/bookings"), tokens.renter)
        .send({ product: lifecycleProduct.id, startDate: dateString(4), endDate: dateString(7) });
      assert.equal(competingRequest.status, 201);
      const competingBooking = competingRequest.body.data.booking;
      bookingIds.push(competingBooking._id);

      const unauthorizedChange = await withCookie(request(app).patch(`/api/bookings/${firstBooking._id}/status`), tokens.outsider)
        .send({ bookingStatus: "confirmed" });
      assert.equal(unauthorizedChange.status, 403);
      const competingConfirmations = await Promise.all([firstBooking._id, competingBooking._id].map((bookingId) =>
        withCookie(request(app).patch(`/api/bookings/${bookingId}/status`), tokens.owner)
          .send({ bookingStatus: "confirmed" })));
      assert.equal(competingConfirmations.filter((response) => response.status === 200).length, 1);
      assert.equal(competingConfirmations.filter((response) => response.status === 409).length, 1);
      const confirmedBooking = competingConfirmations.find((response) => response.status === 200).body.data.booking;

      const overlapping = await withCookie(request(app).post("/api/bookings"), tokens.renter)
        .send({ product: lifecycleProduct.id, startDate: dateString(5), endDate: dateString(8) });
      assert.equal(overlapping.status, 409);
      const tooEarly = await withCookie(request(app).patch(`/api/bookings/${confirmedBooking._id}/status`), tokens.owner)
        .send({ bookingStatus: "active" });
      assert.equal(tooEarly.status, 400);

      const returnProduct = await Product.create({
        owner: owner._id,
        title: `Return item ${runId}`,
        description: "A separate approved listing for a complete return workflow.",
        category: "Travel equipment",
        condition: "good",
        city: "Bengaluru",
        dailyPrice: 80,
        securityDeposit: 100,
        status: "approved",
        isAvailable: true,
      });
      productIds.push(returnProduct._id);
      const activeRequest = await withCookie(request(app).post("/api/bookings"), tokens.renter)
        .send({ product: returnProduct.id, startDate: dateString(0), endDate: dateString(3) });
      assert.equal(activeRequest.status, 201);
      const activeRequestId = activeRequest.body.data.booking._id;
      bookingIds.push(activeRequestId);
      await withCookie(request(app).patch(`/api/bookings/${activeRequestId}/status`), tokens.owner)
        .send({ bookingStatus: "confirmed" }).expect(200);
      await withCookie(request(app).patch(`/api/bookings/${activeRequestId}/status`), tokens.owner)
        .send({ bookingStatus: "active" }).expect(200);

      const returnBeforeRequest = await withCookie(request(app).patch(`/api/bookings/${activeRequestId}/return-status`), tokens.owner)
        .send({ returnStatus: "returned" });
      assert.equal(returnBeforeRequest.status, 403);
      const requestedReturn = await withCookie(request(app).patch(`/api/bookings/${activeRequestId}/return-status`), tokens.renter)
        .send({ returnStatus: "return_requested" });
      assert.equal(requestedReturn.status, 200);
      const confirmedReturn = await withCookie(request(app).patch(`/api/bookings/${activeRequestId}/return-status`), tokens.owner)
        .send({ returnStatus: "returned" });
      assert.equal(confirmedReturn.status, 200);
      assert.equal(confirmedReturn.body.data.booking.bookingStatus, "completed");
      assert.equal(confirmedReturn.body.data.booking.returnStatus, "returned");

      const cancelledRequest = await withCookie(request(app).post("/api/bookings"), tokens.renter)
        .send({ product: lifecycleProduct.id, startDate: dateString(20), endDate: dateString(22) });
      assert.equal(cancelledRequest.status, 201);
      bookingIds.push(cancelledRequest.body.data.booking._id);
      const cancelled = await withCookie(request(app).patch(`/api/bookings/${cancelledRequest.body.data.booking._id}/status`), tokens.renter)
        .send({ bookingStatus: "cancelled" });
      assert.equal(cancelled.status, 200);

      const rejectedRequest = await withCookie(request(app).post("/api/bookings"), tokens.renter)
        .send({ product: lifecycleProduct.id, startDate: dateString(25), endDate: dateString(27) });
      assert.equal(rejectedRequest.status, 201);
      bookingIds.push(rejectedRequest.body.data.booking._id);
      const rejected = await withCookie(request(app).patch(`/api/bookings/${rejectedRequest.body.data.booking._id}/status`), tokens.owner)
        .send({ bookingStatus: "rejected" });
      assert.equal(rejected.status, 200);

      const openedDispute = await withCookie(request(app).post("/api/disputes"), tokens.renter)
        .send({ booking: activeBooking.id, reason: "damage", description: "A seeded active rental needs review." });
      assert.equal(openedDispute.status, 201);
      disputeIds.push(openedDispute.body.data.dispute._id);
      const duplicateDispute = await withCookie(request(app).post("/api/disputes"), tokens.owner)
        .send({ booking: activeBooking.id, reason: "damage", description: "A second dispute should be rejected." });
      assert.equal(duplicateDispute.status, 409);
      const ownerDetails = await withCookie(request(app).get(`/api/disputes/${openedDispute.body.data.dispute._id}`), tokens.owner);
      assert.equal(ownerDetails.status, 200);
      const outsiderDetails = await withCookie(request(app).get(`/api/disputes/${openedDispute.body.data.dispute._id}`), tokens.outsider);
      assert.equal(outsiderDetails.status, 403);
    });
  } finally {
    await Notification.deleteMany({
      $or: [
        { _id: { $in: notificationIds } },
        { recipient: { $in: userIds } },
        { relatedId: { $in: bookingIds } },
        { relatedId: { $in: disputeIds } },
      ],
    });
    if (reviewIds.length) await Review.deleteMany({ _id: { $in: reviewIds } });
    if (disputeIds.length) await Dispute.deleteMany({ _id: { $in: disputeIds } });
    if (bookingIds.length) await Booking.deleteMany({ _id: { $in: bookingIds } });
    if (productIds.length) await Product.deleteMany({ _id: { $in: productIds } });
    if (userIds.length) await User.deleteMany({ _id: { $in: userIds } });
    await mongoose.disconnect();
  }
});
