const jwt = require("jsonwebtoken");

jest.mock("../src/config/redis", () => ({
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
}));

jest.mock("../src/jobs/reminder.job", () => ({
  scheduleTripReminder: jest.fn(),
  cancelTripReminder: jest.fn(),
  rescheduleTripReminder: jest.fn(),
}));

jest.mock("../src/models/User");
jest.mock("../src/models/Trip");
jest.mock("../src/models/Member");
jest.mock("../src/models/Message");
jest.mock("../src/models/Notification");

const bcrypt = require("bcryptjs");
const redis = require("../src/config/redis");
const User = require("../src/models/User");
const Trip = require("../src/models/Trip");
const Member = require("../src/models/Member");
const Notification = require("../src/models/Notification");
const { createExpenseSchema } = require("../src/validations/request.schemas");
const { registerUser, loginUser } = require("../src/controllers/auth.controller");
const {
  getSingleTrip,
  acceptMember,
  rejectMember,
} = require("../src/controllers/trip.controller");
const { assertTrustedReceiptUrl } = require("../src/controllers/ai.controller");
const registerChatHandlers = require("../src/sockets/chat.socket");

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe("Request schema regressions", () => {
  test("createExpenseSchema accepts participant split payload from frontend", () => {
    const validId = "507f1f77bcf86cd799439011";
    const { error, value } = createExpenseSchema.validate({
      amount: "250",
      description: "Dinner",
      category: "Food",
      paidBy: validId,
      splitType: "equal",
      splitWith: JSON.stringify([validId]),
    });

    expect(error).toBeUndefined();
    expect(value.amount).toBe(250);
    expect(value.paidBy).toBe(validId);
    expect(value.splitType).toBe("equal");
  });
});

describe("Auth response sanitization", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = "test-secret";
    jest.clearAllMocks();
  });

  test("registerUser omits password and refreshToken from response", async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({
      _id: "507f1f77bcf86cd799439011",
      name: "Shivam",
      email: "shivam@example.com",
      password: "$2b$10$hashedpassword",
      refreshToken: "secret-refresh",
      toObject() {
        return { ...this };
      },
    });

    const req = {
      body: {
        name: "Shivam",
        email: "shivam@example.com",
        password: "password123",
      },
    };
    const res = createMockRes();

    await registerUser(req, res);

    expect(res.statusCode).toBe(201);
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.refreshToken).toBeUndefined();
    expect(res.body.user.email).toBe("shivam@example.com");
  });

  test("loginUser omits password and refreshToken from response", async () => {
    const hash = await bcrypt.hash("password123", 4);
    User.findOne.mockResolvedValue({
      _id: "507f1f77bcf86cd799439011",
      name: "Shivam",
      email: "shivam@example.com",
      password: hash,
      refreshToken: "secret-refresh",
      toObject() {
        return { ...this };
      },
    });

    const req = {
      body: {
        email: "shivam@example.com",
        password: "password123",
      },
    };
    const res = createMockRes();

    await loginUser(req, res);

    expect(res.statusCode).toBe(200);
    expect(jwt.verify(res.body.token, "test-secret").id).toBe(
      "507f1f77bcf86cd799439011"
    );
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.refreshToken).toBeUndefined();
  });
});

describe("Trip caching and member authorization", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("getSingleTrip handles Redis cache hit with populated admin without crashing", async () => {
    const tripId = "507f1f77bcf86cd799439011";
    const adminId = "507f1f77bcf86cd799439012";

    redis.get.mockResolvedValue(
      JSON.stringify({
        _id: tripId,
        title: "Manali",
        admin: { _id: adminId, name: "Shivam", email: "s@example.com" },
        currentMembers: [adminId],
        aiItinerary: { plan: { tripName: "Manali" } },
      })
    );

    const leanMembers = [
      { _id: adminId, name: "Shivam", email: "s@example.com" },
    ];
    User.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(leanMembers),
      }),
    });

    const req = { params: { id: tripId }, user: { id: adminId } };
    const res = createMockRes();

    await getSingleTrip(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.viewerRole).toBe("admin");
    expect(res.body.currentMembers).toHaveLength(1);
    expect(res.body.aiItinerary).toEqual({ plan: { tripName: "Manali" } });
  });

  test("acceptMember blocks cross-trip memberId IDOR", async () => {
    const tripA = "507f1f77bcf86cd799439011";
    const tripB = "507f1f77bcf86cd799439099";
    const adminId = "507f1f77bcf86cd799439012";
    const memberId = "507f1f77bcf86cd799439013";

    Trip.findById.mockResolvedValue({
      _id: tripA,
      admin: adminId,
    });
    Member.findById.mockResolvedValue({
      _id: memberId,
      tripId: tripB,
      userId: "507f1f77bcf86cd799439014",
      status: "pending",
    });

    const req = {
      params: { tripId: tripA, memberId },
      user: { id: adminId },
      app: { get: jest.fn() },
    };
    const res = createMockRes();

    await acceptMember(req, res);

    expect(res.statusCode).toBe(404);
    expect(Trip.findOneAndUpdate).not.toHaveBeenCalled();
  });

  test("acceptMember rejects when trip is already at maxMembers", async () => {
    const tripId = "507f1f77bcf86cd799439011";
    const adminId = "507f1f77bcf86cd799439012";
    const memberId = "507f1f77bcf86cd799439013";

    Trip.findById.mockResolvedValue({
      _id: tripId,
      admin: adminId,
    });
    Member.findById.mockResolvedValue({
      _id: memberId,
      tripId,
      userId: "507f1f77bcf86cd799439014",
      status: "pending",
      save: jest.fn(),
    });
    Trip.findOneAndUpdate.mockResolvedValue(null);

    const req = {
      params: { tripId, memberId },
      user: { id: adminId },
      app: { get: jest.fn() },
    };
    const res = createMockRes();

    await acceptMember(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Trip is already full");
    expect(Notification.create).not.toHaveBeenCalled();
  });

  test("rejectMember blocks cross-trip memberId IDOR", async () => {
    const tripA = "507f1f77bcf86cd799439011";
    const tripB = "507f1f77bcf86cd799439099";
    const adminId = "507f1f77bcf86cd799439012";
    const memberId = "507f1f77bcf86cd799439013";

    Trip.findById.mockResolvedValue({
      _id: tripA,
      admin: adminId,
    });
    Member.findById.mockResolvedValue({
      _id: memberId,
      tripId: tripB,
      userId: "507f1f77bcf86cd799439014",
      status: "pending",
    });

    const req = {
      params: { tripId: tripA, memberId },
      user: { id: adminId },
      app: { get: jest.fn() },
    };
    const res = createMockRes();

    await rejectMember(req, res);

    expect(res.statusCode).toBe(404);
  });
});

describe("Socket room authorization & receipt URL validation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("join-trip uses socket.userId and ignores spoofed payload userId", async () => {
    const tripId = "507f1f77bcf86cd799439011";
    const attackerId = "507f1f77bcf86cd799439015";
    const adminId = "507f1f77bcf86cd799439012";

    Trip.findById.mockResolvedValue({ _id: tripId, admin: adminId });
    Member.findOne.mockResolvedValue(null);

    const handlers = {};
    const socket = {
      id: "sock-1",
      userId: attackerId,
      join: jest.fn(),
      emit: jest.fn(),
      on: jest.fn((event, handler) => {
        handlers[event] = handler;
      }),
    };
    const io = { to: jest.fn().mockReturnValue({ emit: jest.fn() }) };

    registerChatHandlers(io, socket);
    await handlers["join-trip"]({ tripId, userId: adminId });

    expect(socket.join).not.toHaveBeenCalledWith(tripId);
    expect(socket.emit).toHaveBeenCalledWith("error-message", "Access denied");
  });

  test("assertTrustedReceiptUrl allows Cloudinary HTTPS URLs and blocks SSRF URLs", () => {
    expect(
      assertTrustedReceiptUrl(
        "https://res.cloudinary.com/demo/image/upload/sample.jpg"
      )
    ).toBe("https://res.cloudinary.com/demo/image/upload/sample.jpg");

    expect(() =>
      assertTrustedReceiptUrl("http://169.254.169.254/latest/meta-data/")
    ).toThrow("Receipt image must be a valid HTTPS Cloudinary URL");

    expect(() =>
      assertTrustedReceiptUrl("http://res.cloudinary.com/demo/image/upload/a.jpg")
    ).toThrow("Receipt image must be a valid HTTPS Cloudinary URL");
  });

  test("app.js loads cleanly even without Google OAuth env vars", () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    expect(() => require("../src/app")).not.toThrow();
  });
});
