import { createApiClient } from "./api-client";

export const adminApiClient = createApiClient({
  authPrefix: "/accounts/admin/",
  refreshPath: "/accounts/admin/auth/refresh/",
});
