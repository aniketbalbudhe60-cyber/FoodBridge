import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

export function connectRescueSocket({ onNotification, onDonationUpdate, onStatusChange }) {
  const client = new Client({
    webSocketFactory: () => new SockJS(`${API_BASE}/ws`),
    reconnectDelay: 5000,
    onConnect: () => {
      onStatusChange?.(true);
      client.subscribe("/topic/alerts", (message) => {
        try {
          onNotification?.(JSON.parse(message.body));
        } catch {
          // ignore malformed frame
        }
      });
      client.subscribe("/topic/donations", (message) => {
        try {
          onDonationUpdate?.(JSON.parse(message.body));
        } catch {
          // ignore malformed frame
        }
      });
    },
    onWebSocketClose: () => onStatusChange?.(false),
    onStompError: () => onStatusChange?.(false),
  });

  client.activate();
  return () => {
    client.deactivate();
  };
}
