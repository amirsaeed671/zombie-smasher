/* Peer-to-peer multiplayer via PeerJS (free public cloud broker).
   Rooms are identified by short human-friendly codes (no 0/O/1/I ambiguity). */
import Peer from "peerjs";
import type { DataConnection } from "peerjs";

export type NetMsg =
  | { t: "start" }
  | { t: "state"; s: number; h: number; w: number }
  | { t: "over"; s: number; w: number }
  | { t: "rematch" }
  | { t: "leave" };

export interface NetEvents {
  onConnected?: () => void;
  onMessage?: (m: NetMsg) => void;
  onClosed?: () => void;
  onError?: (err: string) => void;
}

// Unambiguous alphabet: no 0/O, 1/I/L — easy to read out loud
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function makeCode(len = 4): string {
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return out;
}

/** Uppercase and map easily-confused characters onto the room alphabet. */
export function normalizeCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[O0]/g, "Q") // O/0 aren't in the alphabet; map to the closest glyph
    .replace(/[1IL]/g, "J")
    .replace(/[^A-HJ-NP-Z2-9]/g, "")
    .slice(0, 4);
}

const peerId = (code: string) => `zmbsmash-room-${code.toLowerCase()}`;

function errText(err: unknown): string {
  const type = (err as { type?: string })?.type;
  switch (type) {
    case "peer-unavailable":
      return "Room not found. Double-check the code!";
    case "network":
      return "Can't reach the matchmaking server. Check your connection.";
    case "browser-incompatible":
      return "This browser doesn't support WebRTC multiplayer.";
    default:
      return "Connection error. Please try again.";
  }
}

export class NetSession {
  peer: Peer | null = null;
  conn: DataConnection | null = null;
  isHost = false;
  code = "";
  private events: NetEvents = {};
  private destroyed = false;

  setEvents(e: NetEvents) {
    this.events = e;
  }

  send(m: NetMsg) {
    try {
      if (this.conn?.open) this.conn.send(m);
    } catch {
      /* ignore */
    }
  }

  private wireConn(conn: DataConnection) {
    this.conn = conn;
    conn.on("data", (d) => {
      if (!this.destroyed) this.events.onMessage?.(d as NetMsg);
    });
    conn.on("close", () => {
      if (!this.destroyed) this.events.onClosed?.();
    });
    conn.on("error", () => {
      if (!this.destroyed) this.events.onClosed?.();
    });
  }

  /** Create a room with a fresh code; retries on the rare code collision. */
  host(onRoomReady: (code: string) => void) {
    this.isHost = true;
    const attempt = (tries: number) => {
      if (this.destroyed) return;
      const code = makeCode();
      const p = new Peer(peerId(code));
      this.peer = p;
      p.on("open", () => {
        if (this.destroyed) return;
        this.code = code;
        onRoomReady(code);
      });
      p.on("connection", (conn) => {
        conn.on("open", () => {
          if (this.destroyed) return;
          this.wireConn(conn);
          this.events.onConnected?.();
        });
      });
      p.on("error", (err) => {
        if (this.destroyed) return;
        if ((err as { type?: string }).type === "unavailable-id" && tries < 5) {
          try {
            p.destroy();
          } catch {
            /* ignore */
          }
          attempt(tries + 1);
        } else {
          this.events.onError?.(errText(err));
        }
      });
    };
    attempt(0);
  }

  join(code: string) {
    this.isHost = false;
    this.code = code.toUpperCase();
    const p = new Peer();
    this.peer = p;
    p.on("open", () => {
      if (this.destroyed) return;
      const conn = p.connect(peerId(code), { reliable: true });
      conn.on("open", () => {
        if (this.destroyed) return;
        this.wireConn(conn);
        this.events.onConnected?.();
      });
      conn.on("error", () => {
        if (!this.destroyed) this.events.onError?.("Connection failed. Try again.");
      });
    });
    p.on("error", (err) => {
      if (!this.destroyed) this.events.onError?.(errText(err));
    });
  }

  destroy() {
    this.destroyed = true;
    try {
      this.conn?.close();
    } catch {
      /* ignore */
    }
    try {
      this.peer?.destroy();
    } catch {
      /* ignore */
    }
    this.conn = null;
    this.peer = null;
  }
}
