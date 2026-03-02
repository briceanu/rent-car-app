import { useEffect } from "react";
import env from "../config/env";

const REFRESH_INTERVAL_MS = 28 * 60 * 1000; // 28 minutes

export function useTokenRefresh() {
  useEffect(() => {
    const refresh = async () => {
      const refreshToken = localStorage.getItem("refresh_token");
      if (!refreshToken) return;

      try {
        const response = await fetch(`${env.apiBaseUrl}/v1/user/new-access-token`, {
          method: "POST",
          headers: { token: refreshToken },
        });

        if (!response.ok) {
          // Refresh token is invalid/expired — clear storage
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          return;
        }

        const data = await response.json();
        localStorage.setItem("access_token", data.access_token);
      } catch {
        // Network error — silently ignore, will retry next interval
      }
    };

    const intervalId = setInterval(refresh, REFRESH_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, []);
}
