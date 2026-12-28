import { handleAuth } from "../_auth.js";
export const onRequest = ({ request, env }) => handleAuth(request, env, "resend-verification");
