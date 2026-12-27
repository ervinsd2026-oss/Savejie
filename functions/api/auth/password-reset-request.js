import { requestPasswordReset } from "../_password-reset.js";
export const onRequest = ({ request, env }) => requestPasswordReset(request, env);
