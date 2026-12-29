import request from "supertest";
import app from "../../app";
import { UserModel } from "../../models/user.model";
import { AUTH_API, registerAndLogin } from "../helpers";

const ADMIN_USERS_API = "/api/v1/admin/users";

async function createAdmin(email: string) {
  const token = await registerAndLogin(email);
  await UserModel.updateOne({ email }, { role: "admin" });
  return token;
}

describe("User roles", () => {
  it("does not let a user change their own role", async () => {
    const token = await registerAndLogin("user@example.com");

    const res = await request(app)
      .put(`${AUTH_API}/update`)
      .set("Authorization", `Bearer ${token}`)
      .send({ firstName: "Renamed", role: "admin" });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ firstName: "Renamed", role: "user" });
    const list = await request(app).get(ADMIN_USERS_API).set("Authorization", `Bearer ${token}`);
    expect(list.status).toBe(403);
  });

  it("does not let someone register as an admin", async () => {
    const res = await request(app).post(`${AUTH_API}/register`).send({
      firstName: "New", lastName: "User", email: "new@example.com", password: "password123", role: "admin",
    });

    expect(res.body.data.role).toBe("user");
  });

  it("keeps an admin an admin when they save their own profile", async () => {
    const token = await createAdmin("admin@example.com");

    const res = await request(app)
      .put(`${AUTH_API}/update`)
      .set("Authorization", `Bearer ${token}`)
      .send({ firstName: "Renamed" });

    expect(res.body.data.role).toBe("admin");
  });

  it("lets an admin change a role, and keeps it when it is not sent", async () => {
    const token = await createAdmin("admin@example.com");
    await registerAndLogin("other@example.com");
    const other = (await UserModel.findOne({ email: "other@example.com" }))!;
    const update = (body: object) =>
      request(app).put(`${ADMIN_USERS_API}/${other._id}`).set("Authorization", `Bearer ${token}`).send(body);

    expect((await update({ role: "admin" })).body.data.role).toBe("admin");
    expect((await update({ firstName: "Renamed" })).body.data.role).toBe("admin");
  });
});

describe("SECRET_KEY", () => {
  const load = (env: Record<string, string>) => {
    const original = process.env;
    process.env = { ...original, ...env };
    try {
      jest.isolateModules(() => require("../../configs/constant"));
    } finally {
      process.env = original;
    }
  };

  it("refuses to start in production with the public development key", () => {
    expect(() => load({ NODE_ENV: "production", SECRET_KEY: "" })).toThrow(/SECRET_KEY/);
    expect(() => load({ NODE_ENV: "production", SECRET_KEY: "villabaas_secret_key" })).toThrow(/SECRET_KEY/);
    expect(() => load({ NODE_ENV: "production", SECRET_KEY: "a-private-value" })).not.toThrow();
    expect(() => load({ NODE_ENV: "development", SECRET_KEY: "" })).not.toThrow();
  });
});
