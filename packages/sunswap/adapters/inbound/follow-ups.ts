export const SUNSWAP_FOLLOW_UPS: Readonly<Record<string, (subject?: string) => string>> = {
  "sunswap-pool-list-v4": () => "sunswap pool-list --protocol V4",
  "sunswap-position-list": () => "sunswap position-list",
  "sunswap-swap": () => "sunswap swap",
};
