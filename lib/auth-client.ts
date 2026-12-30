import { createAuthClient } from "better-auth/react";

// No baseURL: the browser uses the address of the site it is on.
export const authClient = createAuthClient();

export const { signIn, signUp, signOut, useSession } = authClient;