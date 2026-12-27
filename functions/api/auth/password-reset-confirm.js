import { confirmPasswordReset } from "../_password-reset.js";
export const onRequest = ({ request, env }) => confirmPasswordReset(request, env);
