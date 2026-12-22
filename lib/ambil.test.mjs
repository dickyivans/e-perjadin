import assert from "node:assert/strict";
import { test } from "node:test";
import { ambil, kosongkanCache, sesuaikanVersi } from "./ambil.ts";

test("cache dipakai ulang, kedaluwarsa, dikosongkan, dan tidak menyimpan kegagalan", async (t) => {
    let panggilan = 0, ok = true;
    t.mock.method(globalThis, "fetch", async () => ({ ok, status: ok ? 200 : 500, json: async () => ++panggilan }));
    t.mock.timers.enable({ apis: ["Date"] });

    assert.equal(await ambil("/a"), 1);
    assert.equal(await ambil("/a"), 1);
    t.mock.timers.tick(60_000);
    assert.equal(await ambil("/a"), 2);
    kosongkanCache();
    assert.equal(await ambil("/a"), 3);

    sesuaikanVersi(1);
    assert.equal(await ambil("/a"), 3);
    sesuaikanVersi(1);
    assert.equal(await ambil("/a"), 3);
    sesuaikanVersi(2);
    assert.equal(await ambil("/a"), 4);

    ok = false;
    await assert.rejects(ambil("/b"));
    ok = true;
    assert.equal(await ambil("/b"), 5);
});
