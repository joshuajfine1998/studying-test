"use client";
import { useSyncExternalStore } from "react";
import { getState, subscribe } from "./store";

const serverState = getState();
export const useStore = () => useSyncExternalStore(subscribe, getState, () => serverState);
