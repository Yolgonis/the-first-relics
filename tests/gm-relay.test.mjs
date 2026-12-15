import test from "node:test";
import assert from "node:assert/strict";
import "./foundry-stub.mjs";
import { TFRHandleRelayMessage, TFRRegisterGMOp, TFRRunOnActiveGM, TFRShouldRelay } from "../src/gm-relay.js";

const active = { id: "gm1", isGM: true, isSelf: true };
const second = { id: "gm2", isGM: true, isSelf: true };
const player = { id: "p1", isGM: false, isSelf: true };
const users = { gm1: active, gm2: second, p1: player };
const sent = [];
function connectAs(user) {
  game.user = user;
  game.users = { activeGM: { ...active, isSelf: user.id === active.id }, get: id => users[id] };
  game.socket = { emit: (event, message) => sent.push(message) };
}
let total = 0;
TFRRegisterGMOp("test.add", amount => { total += amount; return { total }; });
TFRRegisterGMOp("test.fail", () => { throw new Error("no"); });

test("the active GM, and a world with one GM, run the change themselves", async () => {
  connectAs(active);
  assert.equal(TFRShouldRelay(), false);
  assert.deepEqual(await TFRRunOnActiveGM("test.add", [5]), { total: 5 });
  assert.equal(sent.length, 0);
});

test("another GM's change is carried out by the active GM, once", async () => {
  connectAs(second);
  assert.equal(TFRShouldRelay(), true);
  const waiting = TFRRunOnActiveGM("test.add", [10]);
  assert.equal(total, 5, "nothing ran on the second GM's client");
  const request = sent.pop();
  assert.deepEqual([request.type, request.name, request.to, request.from], ["request", "test.add", "gm1", "gm2"]);

  connectAs(active);
  await TFRHandleRelayMessage(request, "gm2", message => sent.push(message));
  const response = sent.pop();
  connectAs(player);
  await TFRHandleRelayMessage(response, "gm1", () => assert.fail("a response is not answered"));
  connectAs(second);
  await TFRHandleRelayMessage(response, "gm1", () => assert.fail("a response is not answered"));
  assert.deepEqual(await waiting, { total: 15 });
  assert.equal(total, 15);
});

test("a request from a player is refused, whatever it claims", async () => {
  connectAs(active);
  await TFRHandleRelayMessage({ type: "request", id: "x", name: "test.add", args: [100], to: "gm1", from: "gm2" }, "p1", message => sent.push(message));
  assert.match(sent.pop().error, /Only a GM/);
  assert.equal(total, 15);
});

test("a failure on the active GM's client reaches the GM who asked", async () => {
  connectAs(second);
  const waiting = TFRRunOnActiveGM("test.fail");
  const request = sent.pop();
  connectAs(active);
  await TFRHandleRelayMessage(request, "gm2", message => sent.push(message));
  connectAs(second);
  await TFRHandleRelayMessage(sent.pop(), "gm1", () => {});
  await assert.rejects(waiting, /no/);
});

test("a request that waited too long is refused, not carried out late", async () => {
  connectAs(second);
  game.time = { serverTime: 1000000 };
  const waiting = TFRRunOnActiveGM("test.add", [1000]);
  const request = sent.pop();
  assert.equal(request.sent, 1000000);
  connectAs(active);
  game.time = { serverTime: 1000000 + 26000 };
  await TFRHandleRelayMessage(request, "gm2", message => sent.push(message));
  assert.equal(total, 15, "the change was not applied");
  connectAs(second);
  await TFRHandleRelayMessage(sent.pop(), "gm1", () => {});
  await assert.rejects(waiting, /too late/);
  connectAs(active);
  await TFRHandleRelayMessage({ type: "request", id: "old", name: "test.add", args: [1], to: "gm1", from: "gm2" }, "gm2", message => sent.push(message));
  assert.match(sent.pop().error, /too late/, "a request without a time is refused too");
  delete game.time;
});

test("a player's client never writes relic progress", async () => {
  const { TFRSetRelicAffinity, TFRSetRelicState } = await import("../src/06-relic-state.js");
  connectAs(player);
  let wrote = false;
  const settings = game.settings;
  game.settings = { get: () => ({}), set: async () => { wrote = true; } };
  ui.notifications = { warn: () => {}, info: () => {} };
  assert.equal(await TFRSetRelicAffinity("aegis_dawn", 500, "player"), null);
  await TFRSetRelicState("aegis_dawn", { value: 500 });
  game.settings = settings;
  assert.equal(wrote, false);
  assert.equal(sent.length, 0);
});
