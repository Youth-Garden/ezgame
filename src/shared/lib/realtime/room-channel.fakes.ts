import type { PlayerPresence } from "@/shared/types/room";
import type {
  BroadcastChannelLike,
  LocalChannelEnvironment,
} from "./local-room-channel";
import {
  SupabaseSubscribeStatus,
  type SupabaseChannelLike,
  type SupabaseClientLike,
} from "./supabase-room-channel";

interface FakeInterval {
  callback: () => void;
  intervalMs: number;
  nextAt: number;
}

/** One browser profile: a shared clock and the channels of all its tabs. */
export class FakeBrowser {
  now = 1_000_000;
  readonly postedMessages: unknown[] = [];
  private readonly channels = new Set<FakeBroadcastChannel>();
  private readonly intervals = new Set<FakeInterval>();
  private nextConnection = 0;

  openTab(isVisible = true): FakeTab {
    return new FakeTab(this, isVisible);
  }

  advance(durationMs: number, stepMs = 100): void {
    const endAt = this.now + durationMs;
    while (this.now < endAt) {
      this.now += stepMs;
      this.intervals.forEach((interval) => {
        if (this.now >= interval.nextAt) {
          interval.nextAt += interval.intervalMs;
          interval.callback();
        }
      });
    }
  }

  get openChannelCount(): number {
    return this.channels.size;
  }

  get runningIntervalCount(): number {
    return this.intervals.size;
  }

  createConnectionId(): string {
    this.nextConnection += 1;
    return `conn_${String(this.nextConnection).padStart(3, "0")}`;
  }

  createChannel(name: string): FakeBroadcastChannel {
    const channel = new FakeBroadcastChannel(name, {
      post: (sender, message) => {
        this.postedMessages.push(message);
        Array.from(this.channels).forEach((receiver) => {
          if (receiver === sender || receiver.name !== sender.name) return;
          receiver.onmessage?.({ data: structuredClone(message) });
        });
      },
      close: (closed) => this.channels.delete(closed),
    });
    this.channels.add(channel);
    return channel;
  }

  startInterval(callback: () => void, intervalMs: number): () => void {
    const interval = { callback, intervalMs, nextAt: this.now + intervalMs };
    this.intervals.add(interval);
    return () => this.intervals.delete(interval);
  }
}

class FakeBroadcastChannel implements BroadcastChannelLike {
  onmessage: ((message: { data: unknown }) => void) | null = null;

  constructor(
    readonly name: string,
    private readonly hub: {
      post: (sender: FakeBroadcastChannel, message: unknown) => void;
      close: (channel: FakeBroadcastChannel) => void;
    },
  ) {}

  postMessage(message: unknown): void {
    this.hub.post(this, message);
  }

  close(): void {
    this.hub.close(this);
  }
}

export class FakeTab {
  listenerCount = 0;
  private readonly visibilityListeners = new Set<() => void>();
  private readonly pageHideListeners = new Set<() => void>();
  private readonly pageRestoreListeners = new Set<() => void>();
  private readonly channels: FakeBroadcastChannel[] = [];
  private readonly stopIntervals: Array<() => void> = [];

  constructor(
    private readonly browser: FakeBrowser,
    private isVisible: boolean,
  ) {}

  get environment(): LocalChannelEnvironment {
    return {
      createBroadcastChannel: (name) => {
        const channel = this.browser.createChannel(name);
        this.channels.push(channel);
        return channel;
      },
      createConnectionId: () => this.browser.createConnectionId(),
      now: () => this.browser.now,
      isVisible: () => this.isVisible,
      startInterval: (callback, intervalMs) => {
        const stop = this.browser.startInterval(callback, intervalMs);
        this.stopIntervals.push(stop);
        return stop;
      },
      onVisibilityChange: (callback) =>
        this.listen(this.visibilityListeners, callback),
      onPageHide: (callback) => this.listen(this.pageHideListeners, callback),
      onPageRestore: (callback) =>
        this.listen(this.pageRestoreListeners, callback),
    };
  }

  setVisible(isVisible: boolean): void {
    this.isVisible = isVisible;
    this.visibilityListeners.forEach((listener) => listener());
  }

  /** The tab is closed normally: `pagehide` fires, then everything stops. */
  close(): void {
    this.pageHideListeners.forEach((listener) => listener());
    this.crash();
  }

  /** The tab dies without `pagehide`, so no BYE is sent. */
  crash(): void {
    this.stopIntervals.forEach((stop) => stop());
    this.channels.forEach((channel) => {
      channel.onmessage = null;
      channel.close();
    });
  }

  restoreFromPageCache(): void {
    this.pageRestoreListeners.forEach((listener) => listener());
  }

  private listen(listeners: Set<() => void>, callback: () => void) {
    listeners.add(callback);
    this.listenerCount += 1;
    return () => {
      listeners.delete(callback);
      this.listenerCount -= 1;
    };
  }
}

type FakeListener = (message: {
  payload?: unknown;
  newPresences?: unknown;
  leftPresences?: unknown;
}) => void;

/** One Supabase project: presence and broadcast shared by its clients. */
export class FakeSupabaseServer {
  isReachable = true;
  readonly sentPayloads: unknown[] = [];
  readonly channels = new Set<FakeSupabaseChannel>();
  private readonly presenceByTopic = new Map<
    string,
    Map<FakeSupabaseChannel, PlayerPresence>
  >();

  createClient(): SupabaseClientLike {
    return {
      channel: (name, options) => {
        const channel = new FakeSupabaseChannel(
          this,
          name,
          options.config.presence.key,
        );
        this.channels.add(channel);
        return channel;
      },
      removeChannel: (channel) => {
        const fakeChannel = channel as FakeSupabaseChannel;
        fakeChannel.isSubscribed = false;
        this.channels.delete(fakeChannel);
        this.setPresence(fakeChannel, null);
      },
    };
  }

  presenceState(topic: string): Record<string, PlayerPresence[]> {
    const state: Record<string, PlayerPresence[]> = {};
    this.presenceByTopic.get(topic)?.forEach((presence, channel) => {
      (state[channel.presenceKey] ??= []).push(presence);
    });
    return state;
  }

  setPresence(
    channel: FakeSupabaseChannel,
    presence: PlayerPresence | null,
  ): void {
    const topicPresence =
      this.presenceByTopic.get(channel.topic) ??
      new Map<FakeSupabaseChannel, PlayerPresence>();
    this.presenceByTopic.set(channel.topic, topicPresence);
    if (presence) topicPresence.set(channel, presence);
    else topicPresence.delete(channel);
    this.channels.forEach((receiver) => {
      if (receiver.topic === channel.topic && receiver.isSubscribed) {
        receiver.emit("presence", "sync", {});
      }
    });
  }

  broadcast(sender: FakeSupabaseChannel, event: string, payload: unknown) {
    this.sentPayloads.push(payload);
    this.channels.forEach((receiver) => {
      if (receiver === sender || receiver.topic !== sender.topic) return;
      if (!receiver.isSubscribed) return;
      receiver.emit("broadcast", event, {
        payload: JSON.parse(JSON.stringify(payload)),
      });
    });
  }

  /** The socket drops: every channel reports an error to its owner. */
  dropConnections(): void {
    this.isReachable = false;
    this.channels.forEach((channel) => {
      channel.isSubscribed = false;
      channel.statusCallback?.(SupabaseSubscribeStatus.CHANNEL_ERROR);
    });
  }

  /** The client library rejoins by itself once the service answers again. */
  restoreConnections(): void {
    this.isReachable = true;
    this.channels.forEach((channel) => {
      channel.isSubscribed = true;
      channel.statusCallback?.(SupabaseSubscribeStatus.SUBSCRIBED);
    });
  }
}

export class FakeSupabaseChannel implements SupabaseChannelLike {
  isSubscribed = false;
  statusCallback: ((status: string) => void) | null = null;
  private readonly listeners = new Map<string, FakeListener[]>();

  constructor(
    private readonly server: FakeSupabaseServer,
    readonly topic: string,
    readonly presenceKey: string,
  ) {}

  on(type: string, filter: { event: string }, callback: FakeListener) {
    const key = `${type}:${filter.event}`;
    this.listeners.set(key, [...(this.listeners.get(key) ?? []), callback]);
    return this;
  }

  subscribe(callback?: (status: string) => void): void {
    if (callback) this.statusCallback = callback;
    if (!this.server.isReachable) {
      this.statusCallback?.(SupabaseSubscribeStatus.CHANNEL_ERROR);
      return;
    }
    this.isSubscribed = true;
    this.statusCallback?.(SupabaseSubscribeStatus.SUBSCRIBED);
  }

  async track(presence: PlayerPresence): Promise<string> {
    this.server.setPresence(this, presence);
    return "ok";
  }

  async send(message: { event: string; payload: unknown }): Promise<string> {
    if (!this.isSubscribed) return "error";
    this.server.broadcast(this, message.event, message.payload);
    return "ok";
  }

  presenceState(): Record<string, unknown[]> {
    return this.server.presenceState(this.topic);
  }

  emit(type: string, event: string, message: Parameters<FakeListener>[0]) {
    this.listeners.get(`${type}:${event}`)?.forEach((listener) => {
      listener(message);
    });
  }
}
