import { describe, expect, test } from "bun:test";
import {
  ChannelStatus,
  TransportKind,
  TransportNotice,
  getTransportNotice,
} from "./room-channel";
import { selectTransport } from "./select-transport";

describe("selectTransport (FND-AC-17)", () => {
  test.each([
    [true, true, TransportKind.SUPABASE],
    [true, false, TransportKind.SUPABASE],
    [false, true, TransportKind.LOCAL],
    [false, false, TransportKind.NONE],
  ])(
    "Supabase configured %p, BroadcastChannel %p gives %p",
    (isSupabaseConfigured, hasBroadcastChannel, expected) => {
      expect(
        selectTransport({ isSupabaseConfigured, hasBroadcastChannel }),
      ).toBe(expected);
    },
  );
});

describe("getTransportNotice", () => {
  test("a Supabase room that lost its connection says reconnecting (FND-AC-18)", () => {
    expect(
      getTransportNotice(TransportKind.SUPABASE, ChannelStatus.RECONNECTING),
    ).toBe(TransportNotice.RECONNECTING);
  });

  test("a healthy Supabase room shows nothing", () => {
    expect(
      getTransportNotice(TransportKind.SUPABASE, ChannelStatus.READY),
    ).toBeNull();
    expect(
      getTransportNotice(TransportKind.SUPABASE, ChannelStatus.CONNECTING),
    ).toBeNull();
  });

  test("the local transport says this browser only", () => {
    expect(getTransportNotice(TransportKind.LOCAL, ChannelStatus.READY)).toBe(
      TransportNotice.LOCAL_ONLY,
    );
    expect(getTransportNotice(TransportKind.LOCAL, null)).toBe(
      TransportNotice.LOCAL_ONLY,
    );
  });

  test("no transport says unavailable, whatever the status (FND-AC-31)", () => {
    expect(getTransportNotice(TransportKind.NONE, null)).toBe(
      TransportNotice.UNAVAILABLE,
    );
    expect(getTransportNotice(TransportKind.NONE, ChannelStatus.CLOSED)).toBe(
      TransportNotice.UNAVAILABLE,
    );
  });

  test("nothing is shown before the transport is known", () => {
    expect(getTransportNotice(null, null)).toBeNull();
  });
});
