import test from "node:test";
import assert from "node:assert/strict";
import { publishNostrName } from "./nostrProfileName.js";

function setup(fetchEvent) {
  const posts = [];
  return {
    posts,
    connectToNostr: async () => ({ hexNpub: "abc", ndkInstance: { fetchEvent } }),
    postNostrContent: async (content, kind) => posts.push({ ...JSON.parse(content), kind }),
    timeoutMs: 20,
  };
}

test("a new account gets its name", async () => {
  const nostr = setup(async (filter) => {
    assert.deepEqual(filter, { kinds: [0], authors: ["abc"] });
    return null;
  });
  assert.equal(await publishNostrName("Ana", nostr), true);
  assert.equal(nostr.posts[0].name, "Ana");
  assert.equal(nostr.posts[0].kind, 0);
});

test("an existing Nostr profile keeps everything except its name", async () => {
  const nostr = setup(async () => ({
    content: JSON.stringify({ name: "old", display_name: "Old", about: "Bio", picture: "pic.png", lud16: "a@b.c" }),
  }));
  await publishNostrName("Ana", nostr);
  assert.deepEqual(nostr.posts, [
    { name: "Ana", display_name: "Ana", about: "Bio", picture: "pic.png", lud16: "a@b.c", kind: 0 },
  ]);
});

test("nothing is published when the existing profile can't be read", async () => {
  const slow = setup(() => new Promise(() => {}));
  assert.equal(await publishNostrName("Ana", slow), false);
  assert.deepEqual(slow.posts, []);
  const offline = { ...slow, connectToNostr: async () => null };
  assert.equal(await publishNostrName("Ana", offline), false);
});
