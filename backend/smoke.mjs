// Run with an isolated local mongod on port 27028 and a freshly packaged JAR.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

import { startInbox } from "./smtp-test-inbox.mjs";

const inbox = await startInbox();
const liveUpload = process.argv.includes("--cloudinary");
const db = "foodbridge_test_" + randomUUID().replaceAll("-", "");
const host = "http://127.0.0.1:18081";
const server = spawn("java", [
  "-jar", "target/foodbridge-backend-1.0.0.jar",
  "--server.address=127.0.0.1", "--server.port=18081",
  "--spring.data.mongodb.uri=mongodb://127.0.0.1:27028/" + db,
  "--foodbridge.seed-demo=true", "--spring.mail.host=127.0.0.1", "--spring.mail.port=" + inbox.port,
  "--spring.mail.username=", "--spring.mail.password=", "--foodbridge.mail.from=test@example.invalid",
  "--spring.mail.properties.mail.smtp.auth=false", "--spring.mail.properties.mail.smtp.ssl.enable=false",
  "--spring.mail.properties.mail.smtp.starttls.enable=false", "--spring.mail.properties.mail.smtp.starttls.required=false",
  "--foodbridge.mail.preview=false", ...(liveUpload ? [] : ["--foodbridge.cloudinary.cloud-name=", "--foodbridge.cloudinary.api-key=", "--foodbridge.cloudinary.api-secret="]),
  "--logging.level.root=ERROR", "--spring.main.banner-mode=off"
], { cwd: fileURLToPath(new URL(".", import.meta.url)), windowsHide: true, stdio: "inherit" });

const frontend = createRequire(new URL("../frontend/package.json", import.meta.url));
const { Client } = frontend("@stomp/stompjs");
const SockJS = frontend("sockjs-client");
const socket = new Client({ webSocketFactory: () => new SockJS(host + "/ws"), reconnectDelay: 0 });
const sessions = {};
let checks = 0;
async function api(role, path, method = "GET", data, expected) {
  const headers = {};
  if (role) headers.Authorization = "Bearer " + sessions[role].token;
  const multipart = data instanceof FormData;
  if (data && !multipart) headers["Content-Type"] = "application/json";
  const res = await fetch(host + "/api/" + path, {
    method, headers, body: multipart ? data : JSON.stringify(data), signal: AbortSignal.timeout(multipart ? 60000 : 15000)
  });
  const body = await res.text();
  assert.ok(expected ? res.status === expected : res.ok, method + " " + path + " returned " + res.status);
  checks++;
  return body && JSON.parse(body);
}

try {
  for (let i = 0; i < 60; i++) {
    assert.equal(server.exitCode, null, "Test server exited");
    await delay(500);
    const health = await fetch(host + "/actuator/health").catch(() => null);
    if (health?.ok) break;
    assert.ok(i < 59, "Test server did not become healthy");
  }
  for (const role of ["donor", "ngo", "receiver", "volunteer", "admin"]) {
    sessions[role] = await api(null, "auth/login", "POST", {
      email: role + "@foodbridge.org", password: "FoodBridge@123"
    });
    assert.equal((await api(role, "auth/me")).role, role.toUpperCase());
  }
  console.log("Five role logins and profiles passed");
  const email = "example@example.invalid";
  const password = randomUUID();
  inbox.reject(true);
  await api(null, "auth/register", "POST", {name: "Test", email, password, role: "NGO"}, 503);
  inbox.reject(false);
  const registration = await api(null, "auth/register", "POST", { name: "Test", email, password, role: "NGO" });
  const verificationCode = inbox.code(registration, email, "FoodBridge email verification");
  await api(null, "auth/resend-verification", "POST", {email}, 400);
  await api(null, "auth/verify-email", "POST", {email, otp: verificationCode});
  const account = (await api("admin", "admin/users")).find(u => u.email === email);
  assert.equal(account.approvalStatus, "PENDING");
  for (const action of ["reject", "approve", "suspend", "approve"]) {
    await api("admin", "admin/users/" + account.id + "/" + action, "PUT");
  }
  inbox.reject(true);
  await api(null, "auth/forgot-password", "POST", {email}, 503);
  inbox.reject(false);
  const reset = await api(null, "auth/forgot-password", "POST", {email});
  const newPassword = randomUUID();
  const resetCode = inbox.code(reset, email, "FoodBridge password reset");
  await api(null, "auth/reset-password", "POST", {email, otp: resetCode, newPassword});
  await api(null, "auth/reset-password", "POST", {email, otp: resetCode, newPassword}, 400);
  console.log("SMTP verification, reset, rejection, retry and one-time use passed");
  await api(null, "auth/login", "POST", {email, password: newPassword});
  console.log("Registration, verification, admin review and password reset passed");

  const invalid = new FormData();
  invalid.append("file", new Blob(["not an image"], {type: "image/png"}), "fake.png");
  await api("donor", "media/upload", "POST", invalid, 400);
  const photo = new FormData();
  photo.append("file", new Blob([Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==","base64")], {type:"image/gif"}), "test.gif");
  const image = await api("donor", "media/upload", "POST", photo);
  if (liveUpload) {
    assert.equal(image.provider, "cloudinary");
    const url = new URL(image.url);
    assert.equal(url.origin, "https://res.cloudinary.com");
    const response = await fetch(url, {signal: AbortSignal.timeout(15000)});
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/gif");
    const original = await photo.get("file").arrayBuffer();
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), new Uint8Array(original));
    console.log("Cloudinary image verified:", url.href);
  } else {
    assert.equal(image.provider, "local-fallback");
  }
  const later = new Date(Date.now() + 7200000);
  const food = {
    foodTitle: "Rice", foodCategory: "COOKED_FOOD", quantity: 4, unit: "KG",
    preparationDateTime: new Date(), expiryDateTime: later, storageConditions: "HEATED_HOLDING",
    dietaryType: "VEGETARIAN", pickupAddress: "Kitchen", latitude: 12.97, longitude: 77.61,
    contactName: "Test", contactPhone: "0000000000", safetyConfirmed: true, imageUrl: image.url
  };
  const create = () => api("donor", "donations", "POST", food);
  await api("donor", "donations", "POST", {...food, safetyConfirmed: false}, 400);
  const connected = Promise.withResolvers();
  const received = Promise.withResolvers();
  socket.onConnect = () => {
    socket.subscribe("/topic/alerts", frame => received.resolve(JSON.parse(frame.body)));
    connected.resolve();
  };
  socket.activate();
  const timeout = delay(8000, null, {ref:false}).then(() => { throw Error("WebSocket timeout"); });
  await Promise.race([connected.promise, timeout]);
  const draft = "donations/" + (await create()).id;
  assert.ok(await Promise.race([received.promise, timeout]));
  await socket.deactivate();
  console.log("Live STOMP/SockJS alert passed");
  await api("donor", draft, "PUT", {...food, foodTitle: "Edited"});
  await api("donor", draft, "DELETE");
  await api("donor", "donations/my");
  console.log("Photo upload, safety validation and donation editing passed");
  for (const mode of ["courier", "collection", "decline"]) {
    const donationId = (await create()).id;
    const listing = "donations/" + donationId;
    await api("ngo", listing + "/matches");
    const req = await api("ngo", "requests", "POST", {donationId, requestedQuantity: 4});
    await api("ngo", "requests/my");
    await api("donor", "requests/donor");
    const path = "requests/" + req.id;
    if (mode === "decline") {
      await api("donor", path + "/reject", "PUT");
      assert.equal((await api("donor", listing)).status, "AVAILABLE");
      continue;
    }
    await api("donor", path + "/accept", "PUT");
    if (mode === "courier") {
      const assign = () => api("ngo", "volunteers/assign", "POST", {
        requestId: req.id, volunteerId: sessions.volunteer.user.id
      });
      const declined = await assign();
      await api("ngo", "volunteers/assign", "POST", {
        requestId: req.id, volunteerId: sessions.volunteer.user.id
      }, 400);
      await api("volunteer", "volunteers/tasks/" + declined.id + "/reject", "PUT");
      assert.equal((await api("donor", listing)).status, "ACCEPTED");
      const task = await assign();
      await api("volunteer", "volunteers/tasks");
      for (const action of ["accept", "pickup", "complete"]) {
        await api("volunteer", "volunteers/tasks/" + task.id + "/" + action, "PUT");
      }
    } else {
      await api("ngo", path + "/collect", "PUT");
    }
    await api("ngo", path + "/distribute", "PUT");
    assert.equal((await api("donor", listing)).status, "COMPLETED");
    await api("ngo", path + "/distribute", "PUT", undefined, 400);
  }
  console.log("NGO requests, declines, pickups, volunteer deliveries and distribution passed");
  assert.equal((await api(null, "analytics/overview")).totalSuccessfulDonations, 3);
  await api("ngo", "distributions", "POST", {
    title: "Past", location: "Hall", scheduleDateTime: new Date(0), portionsAvailable: 2
  }, 400);
  const dist = await api("ngo", "distributions", "POST", {
    title: "Dinner", location: "Hall", scheduleDateTime: later, portionsAvailable: 10
  });
  await api("receiver", "receivers/requests", "POST", {distributionId: dist.id, portionsRequested: 2});
  assert.equal((await api("receiver", "receivers/requests/my"))[0].distributionId, dist.id);
  const report = await api("ngo", "donations/" + (await create()).id + "/report", "POST", {reason: "Test"});
  await api("admin", "admin/reports/" + report.id + "/resolve", "PUT", {resolutionNotes: "Checked"});
  const alerts = await api("donor", "notifications");
  await api("donor", "notifications/" + alerts[0].id + "/read", "PATCH");
  for (const path of ["dashboard", "reports", "donations", "requests"]) await api("admin", "admin/" + path);
  for (const path of ["analytics/overview", "analytics/monthly", "analytics/impact", "users/ngos", "users/volunteers", "distributions", "donations?status=AVAILABLE"]) await api(null, path);
  console.log("Receiver, safety reports, notifications, admin, map data and analytics passed.", checks, "HTTP checks");
} finally {
  inbox.close();
  server.kill();
  await socket.deactivate({force:true});
}
