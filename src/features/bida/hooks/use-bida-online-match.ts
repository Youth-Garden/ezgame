"use client";

import { useCallback, useEffect, useRef, type MutableRefObject } from "react";
import { PlayerRole, RealtimeEventType } from "@/shared/types/room";
import { BidaRealtimeEventType, type BidaRealtimeEvent } from "../types";
import { MatchActionType, type SeatRole } from "../types/match";
import { DriverChangeCause, type DriverChange } from "../types/match-driver";
import { createMatch } from "../utils/match/match-machine";
import {
  hasMatchProgressed,
  isMatchStateLike,
  isRemotePlayerAction,
} from "../utils/match/match-wire";
import { useBidaMatch } from "./use-bida-match";

export interface UseBidaOnlineMatchParams {
  myRole: PlayerRole;
  /** False before the match starts and while the opponent is away. */
  isMatchRunning: boolean;
  sendEventRef: MutableRefObject<(event: BidaRealtimeEvent) => Promise<void>>;
}

const createOnlineMatch = () => createMatch(PlayerRole.HOST);

/** Changes the driver makes on its own; the seat owner sends their result. */
const DRIVER_CAUSES = [
  DriverChangeCause.SHOT_SETTLED,
  DriverChangeCause.SHOT_VOIDED,
  DriverChangeCause.CLOCK_EXPIRED,
];

/**
 * The match of a two-client room, decided by the clients (beta, until the
 * server decides in BIDA-08). Each client runs the same rules and engine; a
 * table action travels as that action, and the client of the player at the
 * table also sends the state after each shot, which the other one takes over.
 */
export function useBidaOnlineMatch({
  myRole,
  isMatchRunning,
  sendEventRef,
}: UseBidaOnlineMatchParams) {
  const mySeat: SeatRole | null =
    myRole === PlayerRole.HOST || myRole === PlayerRole.GUEST ? myRole : null;
  const controlledSeats = mySeat ? [mySeat] : [];
  const controlledSeatsRef = useRef(controlledSeats);
  useEffect(() => {
    controlledSeatsRef.current = controlledSeats;
  });

  const send = useCallback(
    (event: BidaRealtimeEvent) => {
      sendEventRef.current(event).catch((error) => {
        console.error("[bida] Failed to send", event.type, error);
      });
    },
    [sendEventRef],
  );

  const handleChange = (change: DriverChange) => {
    const seats = controlledSeatsRef.current;
    if (
      change.cause === DriverChangeCause.LOCAL_ACTION &&
      change.action &&
      isRemotePlayerAction(change.action, [])
    ) {
      send({
        type: BidaRealtimeEventType.BIDA_ACTION,
        payload: { action: change.action },
      });
    } else if (
      DRIVER_CAUSES.includes(change.cause) &&
      seats.includes(change.previous.turn)
    ) {
      send({
        type: BidaRealtimeEventType.BIDA_STATE_SYNC,
        payload: { state: change.state },
      });
    }
  };

  const match = useBidaMatch({
    createInitialState: createOnlineMatch,
    controlledSeats,
    isPaused: !isMatchRunning,
    onChange: handleChange,
  });
  const { getState, adoptState, applyExternalAction, startRematch } = match;

  const handleRealtimeEvent = useCallback(
    (event: BidaRealtimeEvent) => {
      switch (event.type) {
        case RealtimeEventType.REQUEST_ROOM_SYNC:
          if (hasMatchProgressed(getState())) {
            send({
              type: BidaRealtimeEventType.RESPONSE_BIDA_SYNC,
              payload: { state: getState() },
            });
          }
          break;
        case BidaRealtimeEventType.BIDA_STATE_SYNC:
        case BidaRealtimeEventType.RESPONSE_BIDA_SYNC:
          if (isMatchStateLike(event.payload.state)) {
            adoptState(event.payload.state);
          }
          break;
        case BidaRealtimeEventType.BIDA_ACTION:
          if (
            isRemotePlayerAction(
              event.payload.action,
              controlledSeatsRef.current,
            )
          ) {
            applyExternalAction(event.payload.action);
          }
          break;
        case RealtimeEventType.GAME_RESET:
          startRematch();
          break;
        case RealtimeEventType.PLAYER_SURRENDER:
          if (
            event.payload.player === PlayerRole.HOST ||
            event.payload.player === PlayerRole.GUEST
          ) {
            applyExternalAction({
              type: MatchActionType.SURRENDER,
              seat: event.payload.player,
            });
          }
          break;
        default:
          break;
      }
    },
    [getState, adoptState, applyExternalAction, startRematch, send],
  );

  return { ...match, mySeat, handleRealtimeEvent };
}
