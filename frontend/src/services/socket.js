import { io } from "socket.io-client";
import { getToken, SOCKET_URL } from "./api";

let sharedSocket = null;
let sharedToken = null;
let refCount = 0;

export function acquireSocket() {
  const token = getToken();
  if (!token) {
    return null;
  }

  if (sharedSocket && sharedToken !== token) {
    sharedSocket.disconnect();
    sharedSocket = null;
    sharedToken = null;
  }

  if (!sharedSocket) {
    sharedToken = token;
    sharedSocket = io(SOCKET_URL, {
      auth: (cb) => cb({ token: getToken() }),
    });
  }

  refCount += 1;
  return sharedSocket;
}

export function releaseSocket() {
  refCount = Math.max(0, refCount - 1);
  if (refCount === 0 && sharedSocket) {
    sharedSocket.disconnect();
    sharedSocket = null;
    sharedToken = null;
  }
}

export function disconnectSharedSocket() {
  refCount = 0;
  if (sharedSocket) {
    sharedSocket.disconnect();
    sharedSocket = null;
    sharedToken = null;
  }
}
